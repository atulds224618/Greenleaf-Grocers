
from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    flash,
    session,
    jsonify
)

from database import db
import models

import os
import re
import random

from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps

from datetime import datetime, date
from decimal import Decimal, InvalidOperation


app = Flask(__name__)

app.secret_key = os.environ.get(
    'SECRET_KEY',
    'greenleaf-development-secret-key'
)


# =========================================
# DATABASE CONFIGURATION
# =========================================

basedir = os.path.abspath(os.path.dirname(__file__))

app.config['SQLALCHEMY_DATABASE_URI'] = (
    'sqlite:///' + os.path.join(basedir, 'greenleaf.db')
)

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)


# =========================================
# GENERAL HELPER FUNCTIONS
# =========================================

def generate_username(full_name):

    name = full_name.lower()
    name = re.sub(r'[^a-z0-9]', '', name)

    while True:

        number = random.randint(1000, 9999)
        username = f"{name}{number}"

        existing_user = models.User.query.filter_by(
            username=username
        ).first()

        if not existing_user:
            return username


def login_required(route_function):

    @wraps(route_function)
    def wrapper(*args, **kwargs):

        if 'user_id' not in session:
            flash('Please log in to access this page.', 'error')
            return redirect(url_for('login'))

        return route_function(*args, **kwargs)

    return wrapper


# =========================================
# HOME PAGE
# =========================================

@app.route('/')
def home():

    return render_template('Home.html')


# =========================================
# LOGIN
# =========================================

@app.route('/login', methods=['GET', 'POST'])
def login():

    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':

        login_input = request.form.get('username', '').strip()
        password = request.form.get('password', '')

        if not login_input or not password:

            flash(
                'Please enter your username/email and password.',
                'error'
            )

            return redirect(url_for('login'))

        user = models.User.query.filter(
            db.or_(
                models.User.username == login_input,
                models.User.email == login_input.lower()
            )
        ).first()

        if user and check_password_hash(
            user.password_hash,
            password
        ):

            session.clear()

            session['user_id'] = user.id
            session['username'] = user.username
            session['full_name'] = user.full_name

            flash(
                f'Welcome back, {user.full_name}!',
                'success'
            )

            return redirect(url_for('dashboard'))

        flash(
            'Invalid username/email or password.',
            'error'
        )

        return redirect(url_for('login'))

    return render_template('index.html')


# =========================================
# REGISTRATION
# =========================================

@app.route('/register', methods=['GET', 'POST'])
def register():

    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':

        store_name = request.form.get('store_name', '').strip()
        store_type = request.form.get('store_type', '').strip()
        store_phone = request.form.get('store_phone', '').strip()
        store_address = request.form.get('store_address', '').strip()

        owner_name = request.form.get('owner_name', '').strip()
        email = request.form.get('email', '').strip().lower()
        owner_phone = request.form.get('owner_phone', '').strip()

        password = request.form.get('password', '')
        confirm_password = request.form.get('confirm_password', '')

        terms = request.form.get('terms')

        if not all([
            store_name,
            store_type,
            store_phone,
            store_address,
            owner_name,
            email,
            owner_phone,
            password,
            confirm_password
        ]):

            flash(
                'Please fill in all required fields.',
                'error'
            )

            return redirect(url_for('register'))

        if terms != 'accepted':

            flash(
                'Please accept the Terms and Conditions.',
                'error'
            )

            return redirect(url_for('register'))

        if not re.fullmatch(r'[0-9]{10}', store_phone):

            flash(
                'Please enter a valid store phone number.',
                'error'
            )

            return redirect(url_for('register'))

        if not re.fullmatch(r'[0-9]{10}', owner_phone):

            flash(
                'Please enter a valid owner phone number.',
                'error'
            )

            return redirect(url_for('register'))

        if len(password) < 8:

            flash(
                'Password must contain at least 8 characters.',
                'error'
            )

            return redirect(url_for('register'))

        if password != confirm_password:

            flash(
                'Passwords do not match.',
                'error'
            )

            return redirect(url_for('register'))

        existing_user = models.User.query.filter_by(
            email=email
        ).first()

        if existing_user:

            flash(
                'An account with this email already exists.',
                'error'
            )

            return redirect(url_for('register'))

        username = generate_username(owner_name)

        password_hash = generate_password_hash(password)

        try:

            new_user = models.User(
                full_name=owner_name,
                username=username,
                email=email,
                phone=owner_phone,
                password_hash=password_hash
            )

            new_store = models.Store(
                store_name=store_name,
                store_type=store_type,
                store_phone=store_phone,
                store_address=store_address
            )

            new_user.store = new_store

            db.session.add(new_user)
            db.session.commit()

            session['user_id'] = new_user.id
            session['username'] = new_user.username
            session['full_name'] = new_user.full_name

            flash(
                f'Welcome to GreenLeaf! Your username is {username}',
                'success'
            )

            return redirect(url_for('dashboard'))

        except Exception as e:

            db.session.rollback()

            print("Registration Error:", e)

            flash(
                'Something went wrong during registration. Please try again.',
                'error'
            )

            return redirect(url_for('register'))

    return render_template('register.html')


# =========================================
# DASHBOARD
# =========================================

@app.route('/dashboard')
@login_required
def dashboard():

    return render_template('dashboard.html')


# =========================================
# MY ACCOUNT
# =========================================

@app.route('/my-account')
@login_required
def my_account():

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user:

        session.clear()

        flash(
            'Your account could not be found. Please log in again.',
            'error'
        )

        return redirect(url_for('login'))

    return render_template(
        'my_account.html',
        user=user
    )


# =========================================
# STORE INFORMATION
# =========================================

@app.route('/store-information')
@login_required
def store_information():

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user:

        session.clear()

        flash(
            'Your account could not be found. Please log in again.',
            'error'
        )

        return redirect(url_for('login'))

    store = user.store

    if not store:

        flash(
            'No store information was found for your account.',
            'error'
        )

        return redirect(url_for('dashboard'))

    return render_template(
        'store_information.html',
        user=user,
        store=store
    )


# =========================================
# ACCOUNT SETTINGS
# =========================================

@app.route('/account-settings', methods=['GET', 'POST'])
@login_required
def account_settings():

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user:

        session.clear()

        flash(
            'Your account could not be found. Please log in again.',
            'error'
        )

        return redirect(url_for('login'))

    store = user.store

    if not store:

        flash(
            'No store information was found for your account.',
            'error'
        )

        return redirect(url_for('dashboard'))

    if request.method == 'POST':

        full_name = request.form.get('full_name', '').strip()
        email = request.form.get('email', '').strip().lower()
        phone = request.form.get('phone', '').strip()

        store_name = request.form.get('store_name', '').strip()
        store_type = request.form.get('store_type', '').strip()
        store_phone = request.form.get('store_phone', '').strip()
        store_address = request.form.get('store_address', '').strip()

        current_password = request.form.get('current_password', '')
        new_password = request.form.get('new_password', '')
        confirm_password = request.form.get('confirm_password', '')

        required_fields = [
            full_name,
            email,
            phone,
            store_name,
            store_type,
            store_phone,
            store_address
        ]

        if not all(required_fields):

            flash(
                'Please fill in all required account and store fields.',
                'error'
            )

        elif not re.fullmatch(r'[0-9]{10}', phone):

            flash(
                'Please enter a valid 10-digit owner phone number.',
                'error'
            )

        elif not re.fullmatch(r'[0-9]{10}', store_phone):

            flash(
                'Please enter a valid 10-digit store phone number.',
                'error'
            )

        elif models.User.query.filter(
            models.User.email == email,
            models.User.id != user.id
        ).first():

            flash(
                'This email address is already registered.',
                'error'
            )

        elif current_password or new_password or confirm_password:

            if not current_password:

                flash(
                    'Enter your current password to change it.',
                    'error'
                )

            elif not check_password_hash(
                user.password_hash,
                current_password
            ):

                flash(
                    'Your current password is incorrect.',
                    'error'
                )

            elif len(new_password) < 8:

                flash(
                    'Your new password must contain at least 8 characters.',
                    'error'
                )

            elif new_password != confirm_password:

                flash(
                    'New password and confirmation do not match.',
                    'error'
                )

            else:

                user.full_name = full_name
                user.email = email
                user.phone = phone

                store.store_name = store_name
                store.store_type = store_type
                store.store_phone = store_phone
                store.store_address = store_address

                user.password_hash = generate_password_hash(
                    new_password
                )

                try:

                    db.session.commit()

                    session['full_name'] = user.full_name
                    session['username'] = user.username

                    flash(
                        'Account and store information updated successfully!',
                        'success'
                    )

                    return redirect(
                        url_for('account_settings')
                    )

                except Exception as e:

                    db.session.rollback()

                    print("Account Settings Error:", e)

                    flash(
                        'Something went wrong while updating your information.',
                        'error'
                    )

        else:

            user.full_name = full_name
            user.email = email
            user.phone = phone

            store.store_name = store_name
            store.store_type = store_type
            store.store_phone = store_phone
            store.store_address = store_address

            try:

                db.session.commit()

                session['full_name'] = user.full_name
                session['username'] = user.username

                flash(
                    'Account and store information updated successfully!',
                    'success'
                )

                return redirect(
                    url_for('account_settings')
                )

            except Exception as e:

                db.session.rollback()

                print("Account Settings Error:", e)

                flash(
                    'Something went wrong while updating your information.',
                    'error'
                )

    return render_template(
        'account_settings.html',
        user=user,
        store=store
    )


# =========================================
# PRODUCT HELPER FUNCTIONS
# =========================================

def get_product_form_data():

    return {

        'product_name': request.form.get(
            'product_name', ''
        ).strip(),

        'brand': request.form.get(
            'brand', ''
        ).strip(),

        'barcode': request.form.get(
            'barcode', ''
        ).strip(),

        'category': request.form.get(
            'category', ''
        ).strip(),

        'purchase_price': request.form.get(
            'purchase_price', ''
        ).strip(),

        'selling_price': request.form.get(
            'selling_price', ''
        ).strip(),

        'mrp': request.form.get(
            'mrp', ''
        ).strip(),

        'gst': request.form.get(
            'gst', '0'
        ).strip() or '0',

        'stock_quantity': request.form.get(
            'stock_quantity', ''
        ).strip(),

        'unit': request.form.get(
            'unit', ''
        ).strip(),

        'min_stock_level': request.form.get(
            'min_stock_level', ''
        ).strip(),

        'reorder_quantity': request.form.get(
            'reorder_quantity', ''
        ).strip(),

        'supplier_id': request.form.get(
            'supplier_id', ''
        ).strip(),

        'expiry_date': request.form.get(
            'expiry_date', ''
        ).strip(),

        'status': request.form.get(
            'status', 'active'
        ).strip().lower()

    }


def generate_product_sku(store_id):

    existing_skus = models.Product.query.filter_by(
        store_id=store_id
    ).all()

    highest_number = 0

    for product in existing_skus:

        match = re.fullmatch(
            r'GL-PROD-(\d+)',
            product.sku
        )

        if match:

            highest_number = max(
                highest_number,
                int(match.group(1))
            )

    next_number = highest_number + 1

    while True:

        sku = f"GL-PROD-{next_number:03d}"

        existing_product = models.Product.query.filter_by(
            store_id=store_id,
            sku=sku
        ).first()

        if not existing_product:
            return sku

        next_number += 1


def validate_product_form(data, store_id):

    required_fields = [
        data['product_name'],
        data['category'],
        data['purchase_price'],
        data['selling_price'],
        data['mrp'],
        data['stock_quantity'],
        data['unit'],
        data['min_stock_level'],
        data['reorder_quantity']
    ]

    if not all(required_fields):

        raise ValueError(
            'Please fill in all required fields.'
        )

    try:

        purchase_price = Decimal(data['purchase_price'])
        selling_price = Decimal(data['selling_price'])
        mrp = Decimal(data['mrp'])
        gst = Decimal(data['gst'])

    except InvalidOperation:

        raise ValueError(
            'Please enter valid prices and GST values.'
        )

    prices = [
        purchase_price,
        selling_price,
        mrp,
        gst
    ]

    if not all(value.is_finite() for value in prices):

        raise ValueError(
            'Please enter valid numeric values.'
        )

    if any(value < 0 for value in prices):

        raise ValueError(
            'Prices and GST cannot be negative.'
        )

    if gst > 100:

        raise ValueError(
            'GST cannot exceed 100%.'
        )

    if mrp < selling_price:

        raise ValueError(
            'MRP must be equal to or greater than selling price.'
        )

    try:

        stock_quantity = int(data['stock_quantity'])
        min_stock_level = int(data['min_stock_level'])
        reorder_quantity = int(data['reorder_quantity'])

    except ValueError:

        raise ValueError(
            'Please enter valid whole-number quantities.'
        )

    if stock_quantity < 0:

        raise ValueError(
            'Stock quantity cannot be negative.'
        )

    if min_stock_level < 0:

        raise ValueError(
            'Minimum stock level cannot be negative.'
        )

    if reorder_quantity < 1:

        raise ValueError(
            'Reorder quantity must be at least 1.'
        )

    if data['category'] not in [
        'Dairy',
        'Bakery',
        'Grocery'
    ]:

        raise ValueError(
            'Please select a valid category.'
        )

    allowed_units = [
        'piece',
        'kg',
        'g',
        'litre',
        'ml',
        'dozen'
    ]

    if data['unit'] not in allowed_units:

        raise ValueError(
            'Please select a valid unit.'
        )

    if data['status'] not in ['active', 'inactive']:

        raise ValueError(
            'Please select a valid product status.'
        )

    parsed_expiry_date = None

    if data['expiry_date']:

        try:

            parsed_expiry_date = date.fromisoformat(
                data['expiry_date']
            )

        except ValueError:

            raise ValueError(
                'Please enter a valid expiry date.'
            )

    selected_supplier = None

    if data['supplier_id']:

        try:

            supplier_id = int(data['supplier_id'])

        except ValueError:

            raise ValueError(
                'Please select a valid supplier.'
            )

        selected_supplier = models.Supplier.query.filter_by(
            id=supplier_id,
            store_id=store_id
        ).first()

        if not selected_supplier:

            raise ValueError(
                'Please select a valid supplier.'
            )

    return {

        'purchase_price': purchase_price,
        'selling_price': selling_price,
        'mrp': mrp,
        'gst': gst,

        'stock_quantity': stock_quantity,
        'min_stock_level': min_stock_level,
        'reorder_quantity': reorder_quantity,

        'expiry_date': parsed_expiry_date,

        'supplier': selected_supplier

    }


# =========================================
# PRODUCTS
# =========================================

@app.route('/products', methods=['GET', 'POST'])
@login_required
def products():

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user:

        session.clear()

        return jsonify({
            'success': False,
            'message': 'Your account could not be found. Please log in again.'
        }), 401

    store = user.store

    if not store:

        flash(
            'No store is linked to your account.',
            'error'
        )

        return redirect(url_for('dashboard'))

    if request.method == 'POST':

        data = get_product_form_data()

        try:

            validated = validate_product_form(
                data,
                store.id
            )

            sku = generate_product_sku(store.id)

            new_product = models.Product(

                product_name=data['product_name'],
                sku=sku,

                brand=data['brand'] or None,
                barcode=data['barcode'] or None,
                category=data['category'],

                purchase_price=validated['purchase_price'],
                selling_price=validated['selling_price'],
                mrp=validated['mrp'],
                gst=validated['gst'],

                stock_quantity=validated['stock_quantity'],
                unit=data['unit'],
                min_stock_level=validated['min_stock_level'],
                reorder_quantity=validated['reorder_quantity'],

                expiry_date=validated['expiry_date'],
                status=data['status'],

                store_id=store.id,
                supplier=validated['supplier']

            )

            db.session.add(new_product)
            db.session.commit()

            return jsonify({

                'success': True,
                'message': 'Product added successfully!',

                'product': {
                    'id': new_product.id,
                    'sku': new_product.sku
                }

            }), 201

        except (ValueError, InvalidOperation, TypeError) as e:

            db.session.rollback()

            return jsonify({
                'success': False,
                'message': str(e)
            }), 400

        except Exception as e:

            db.session.rollback()

            print('Add Product Error:', e)

            return jsonify({
                'success': False,
                'message': 'Something went wrong while adding the product.'
            }), 500

    product_list = models.Product.query.filter_by(
        store_id=store.id
    ).order_by(
        models.Product.created_at.desc()
    ).all()

    supplier_list = models.Supplier.query.filter_by(
        store_id=store.id
    ).order_by(
        models.Supplier.supplier_name.asc()
    ).all()

    return render_template(
        'products.html',
        products=product_list,
        suppliers=supplier_list
    )


# =========================================
# UPDATE PRODUCT
# =========================================

@app.route('/products/<int:product_id>/update', methods=['POST'])
@login_required
def update_product(product_id):

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        return jsonify({
            'success': False,
            'message': 'Your store could not be found.'
        }), 404

    product = models.Product.query.filter_by(
        id=product_id,
        store_id=user.store.id
    ).first()

    if not product:

        return jsonify({
            'success': False,
            'message': 'Product not found.'
        }), 404

    data = get_product_form_data()

    try:

        validated = validate_product_form(
            data,
            user.store.id
        )

        product.product_name = data['product_name']
        product.brand = data['brand'] or None
        product.barcode = data['barcode'] or None
        product.category = data['category']

        product.purchase_price = validated['purchase_price']
        product.selling_price = validated['selling_price']
        product.mrp = validated['mrp']
        product.gst = validated['gst']

        product.stock_quantity = validated['stock_quantity']
        product.unit = data['unit']
        product.min_stock_level = validated['min_stock_level']
        product.reorder_quantity = validated['reorder_quantity']

        product.expiry_date = validated['expiry_date']
        product.status = data['status']

        product.supplier = validated['supplier']

        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Product updated successfully!'
        })

    except (ValueError, InvalidOperation, TypeError) as e:

        db.session.rollback()

        return jsonify({
            'success': False,
            'message': str(e)
        }), 400

    except Exception as e:

        db.session.rollback()

        print('Update Product Error:', e)

        return jsonify({
            'success': False,
            'message': 'Something went wrong while updating the product.'
        }), 500


# =========================================
# DELETE PRODUCT
# =========================================

@app.route('/products/<int:product_id>/delete', methods=['POST'])
@login_required
def delete_product(product_id):

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        return jsonify({
            'success': False,
            'message': 'Your store could not be found.'
        }), 404

    product = models.Product.query.filter_by(
        id=product_id,
        store_id=user.store.id
    ).first()

    if not product:

        return jsonify({
            'success': False,
            'message': 'Product not found.'
        }), 404

    try:

        db.session.delete(product)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Product deleted successfully!'
        })

    except Exception as e:

        db.session.rollback()

        print('Delete Product Error:', e)

        return jsonify({
            'success': False,
            'message': 'Something went wrong while deleting the product.'
        }), 500


# =========================================
# SUPPLIER HELPER FUNCTIONS
# =========================================

def get_supplier_form_data():

    return {

        'supplier_name': request.form.get(
            'supplierName', ''
        ).strip(),

        'contact_person': request.form.get(
            'contactPerson', ''
        ).strip(),

        'phone': request.form.get(
            'phone', ''
        ).strip(),

        'email': request.form.get(
            'email', ''
        ).strip().lower(),

        'address': request.form.get(
            'address', ''
        ).strip(),

        'category': request.form.get(
            'category', ''
        ).strip(),

        'status': request.form.get(
            'status', 'Active'
        ).strip()

    }


def validate_supplier_form(data):

    required_fields = [
        data['supplier_name'],
        data['contact_person'],
        data['phone'],
        data['category'],
        data['status']
    ]

    if not all(required_fields):

        raise ValueError(
            'Please fill in all required supplier fields.'
        )

    if not re.fullmatch(
        r'[0-9]{10}',
        data['phone']
    ):

        raise ValueError(
            'Please enter a valid 10-digit phone number.'
        )

    if data['email'] and not re.fullmatch(
        r'[^@\s]+@[^@\s]+\.[^@\s]+',
        data['email']
    ):

        raise ValueError(
            'Please enter a valid email address.'
        )

    allowed_categories = [
        'Dairy',
        'Vegetables',
        'Fruits',
        'Grains',
        'FMCG',
        'Beverages',
        'Bakery',
        'Other'
    ]

    if data['category'] not in allowed_categories:

        raise ValueError(
            'Please select a valid supplier category.'
        )

    if data['status'] not in ['Active', 'Inactive']:

        raise ValueError(
            'Please select a valid supplier status.'
        )

    return True


# =========================================
# BILLING
# =========================================

@app.route('/billing')
@app.route('/billings')
@login_required
def billings():

    return render_template('billings.html')


# =========================================
# BILLING PRODUCTS API
# =========================================

@app.route('/api/billing/products', methods=['GET'])
@login_required
def get_billing_products():

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        return jsonify({
            'success': False,
            'message': 'Your store could not be found.'
        }), 404

    store_id = user.store.id

    # Fetch active products with available stock
    # belonging only to the logged-in user's store.

    products = models.Product.query.filter(
        models.Product.store_id == store_id,
        db.func.lower(models.Product.status) == 'active',
        models.Product.stock_quantity > 0
    ).order_by(
        models.Product.product_name.asc()
    ).all()

    product_list = []

    for product in products:

        product_list.append({

            'id': product.id,
            'sku': product.sku,

            'name': product.product_name,
            'barcode': product.barcode or '',

            'category': product.category,

            'price': float(product.selling_price),
            'stock': product.stock_quantity,

            'gst': float(product.gst),
            'unit': product.unit

        })

    return jsonify({

        'success': True,
        'products': product_list

    }), 200


# =========================================
# REPORTS
# =========================================

@app.route('/reports')
@login_required
def reports():

    return render_template('reports.html')


# =========================================
# SUPPLIERS
# =========================================

@app.route('/suppliers', methods=['GET', 'POST'])
@login_required
def suppliers():

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        session.clear()

        if 'application/json' in request.headers.get('Accept', ''):

            return jsonify({
                'success': False,
                'message': 'Your store could not be found. Please log in again.'
            }), 401

        flash(
            'Your store could not be found. Please log in again.',
            'error'
        )

        return redirect(url_for('login'))

    store_id = user.store.id

    # =====================================
    # ADD SUPPLIER
    # =====================================

    if request.method == 'POST':

        data = get_supplier_form_data()

        try:

            validate_supplier_form(data)

            new_supplier = models.Supplier(

                supplier_name=data['supplier_name'],
                contact_person=data['contact_person'],
                phone=data['phone'],

                email=data['email'] or None,
                address=data['address'] or None,

                category=data['category'],
                status=data['status'],

                store_id=store_id

            )

            db.session.add(new_supplier)
            db.session.commit()

            return jsonify({

                'success': True,
                'message': 'Supplier added successfully!',

                'supplier': {
                    'id': new_supplier.id,
                    'supplier_name': new_supplier.supplier_name
                }

            }), 201

        except ValueError as e:

            db.session.rollback()

            return jsonify({
                'success': False,
                'message': str(e)
            }), 400

        except Exception as e:

            db.session.rollback()

            print('Add Supplier Error:', e)

            return jsonify({
                'success': False,
                'message': 'Something went wrong while adding the supplier.'
            }), 500

    # =====================================
    # FETCH SUPPLIERS
    # =====================================

    supplier_list = models.Supplier.query.filter_by(
        store_id=store_id
    ).order_by(
        models.Supplier.created_at.desc()
    ).all()

    total_suppliers = len(supplier_list)

    active_suppliers = sum(
        1 for supplier in supplier_list
        if supplier.status == 'Active'
    )

    inactive_suppliers = sum(
        1 for supplier in supplier_list
        if supplier.status == 'Inactive'
    )

    # =====================================
    # COUNT PRODUCTS FOR EACH SUPPLIER
    # =====================================

    supplier_product_counts = {}

    for supplier in supplier_list:

        product_count = models.Product.query.filter_by(
            supplier_id=supplier.id,
            store_id=store_id
        ).count()

        supplier_product_counts[supplier.id] = product_count

    total_products_supplied = sum(
        supplier_product_counts.values()
    )

    # =====================================
    # RETURN JSON FOR JAVASCRIPT
    # =====================================

    if 'application/json' in request.headers.get('Accept', ''):

        return jsonify({

            'success': True,

            'suppliers': [

                {
                    'id': supplier.id,
                    'name': supplier.supplier_name,
                    'contactPerson': supplier.contact_person,
                    'phone': supplier.phone,
                    'email': supplier.email or '',
                    'address': supplier.address or '',
                    'category': supplier.category,
                    'status': supplier.status,
                    'products': supplier_product_counts[supplier.id]
                }

                for supplier in supplier_list

            ],

            'summary': {

                'total': total_suppliers,
                'active': active_suppliers,
                'inactive': inactive_suppliers,
                'products': total_products_supplied

            }

        })

    # =====================================
    # RETURN HTML PAGE
    # =====================================

    return render_template(
        'suppliers.html',
        suppliers=supplier_list,
        total_suppliers=total_suppliers,
        active_suppliers=active_suppliers,
        inactive_suppliers=inactive_suppliers,
        total_products_supplied=total_products_supplied
    )


# =========================================
# SUPPLIER DETAILS
# =========================================

@app.route('/suppliers/<int:supplier_id>', methods=['GET'])
@login_required
def supplier_details(supplier_id):

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        return jsonify({
            'success': False,
            'message': 'Your store could not be found.'
        }), 404

    store_id = user.store.id

    supplier = models.Supplier.query.filter_by(
        id=supplier_id,
        store_id=store_id
    ).first()

    if not supplier:

        return jsonify({
            'success': False,
            'message': 'Supplier not found.'
        }), 404

    products = models.Product.query.filter_by(
        supplier_id=supplier.id,
        store_id=store_id
    ).order_by(
        models.Product.product_name.asc()
    ).all()

    return jsonify({

        'success': True,

        'supplier': {

            'id': supplier.id,
            'supplier_name': supplier.supplier_name,
            'contact_person': supplier.contact_person,
            'phone': supplier.phone,

            'email': supplier.email or '',
            'address': supplier.address or '',

            'category': supplier.category,
            'status': supplier.status,

            'products': [

                {
                    'id': product.id,
                    'name': product.product_name,
                    'sku': product.sku,
                    'stock': product.stock_quantity
                }

                for product in products

            ],

            'product_count': len(products)

        }

    })


# =========================================
# UPDATE SUPPLIER
# =========================================

@app.route(
    '/suppliers/<int:supplier_id>/update',
    methods=['POST']
)
@login_required
def update_supplier(supplier_id):

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        return jsonify({
            'success': False,
            'message': 'Your store could not be found.'
        }), 404

    supplier = models.Supplier.query.filter_by(
        id=supplier_id,
        store_id=user.store.id
    ).first()

    if not supplier:

        return jsonify({
            'success': False,
            'message': 'Supplier not found.'
        }), 404

    data = get_supplier_form_data()

    try:

        validate_supplier_form(data)

        supplier.supplier_name = data['supplier_name']
        supplier.contact_person = data['contact_person']
        supplier.phone = data['phone']

        supplier.email = data['email'] or None
        supplier.address = data['address'] or None

        supplier.category = data['category']
        supplier.status = data['status']

        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Supplier updated successfully!'
        })

    except ValueError as e:

        db.session.rollback()

        return jsonify({
            'success': False,
            'message': str(e)
        }), 400

    except Exception as e:

        db.session.rollback()

        print('Update Supplier Error:', e)

        return jsonify({
            'success': False,
            'message': 'Something went wrong while updating the supplier.'
        }), 500


# =========================================
# DELETE SUPPLIER
# =========================================

@app.route(
    '/suppliers/<int:supplier_id>/delete',
    methods=['POST']
)
@login_required
def delete_supplier(supplier_id):

    user = db.session.get(
        models.User,
        session['user_id']
    )

    if not user or not user.store:

        return jsonify({
            'success': False,
            'message': 'Your store could not be found.'
        }), 404

    store_id = user.store.id

    supplier = models.Supplier.query.filter_by(
        id=supplier_id,
        store_id=store_id
    ).first()

    if not supplier:

        return jsonify({
            'success': False,
            'message': 'Supplier not found.'
        }), 404

    try:

        # Preserve products and unlink them from this supplier.

        linked_products = models.Product.query.filter_by(
            supplier_id=supplier.id,
            store_id=store_id
        ).all()

        for product in linked_products:

            product.supplier_id = None

        db.session.delete(supplier)

        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Supplier deleted successfully!'
        })

    except Exception as e:

        db.session.rollback()

        print('Delete Supplier Error:', e)

        return jsonify({
            'success': False,
            'message': 'Something went wrong while deleting the supplier.'
        }), 500


# =========================================
# LOGOUT
# =========================================

@app.route('/logout')
@login_required
def logout():

    session.clear()

    flash(
        'You have been logged out successfully.',
        'success'
    )

    return redirect(url_for('login'))


# =========================================
# APPLICATION START
# =========================================

if __name__ == '__main__':

    with app.app_context():

        db.create_all()

    app.run(debug=True)
