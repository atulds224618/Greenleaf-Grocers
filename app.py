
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

from datetime import datetime, date, time, timedelta
from decimal import (
    Decimal,
    InvalidOperation,
    ROUND_HALF_UP
)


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




@app.route('/api/dashboard')
@login_required
def dashboard_data():

    current_user = models.User.query.get(session.get('user_id'))

    if not current_user or not current_user.store:
        return jsonify({
            "success": False,
            "message": "Store not found."
        }), 404

    store_id = current_user.store.id

    today = date.today()

    month_start = today.replace(day=1)

    # =========================================
    # 1. CURRENT MONTH PAID SALES
    # =========================================

    monthly_sales = models.Sale.query.filter(
        models.Sale.store_id == store_id,
        models.Sale.payment_status.ilike("paid"),
        models.Sale.sale_date >= datetime.combine(
            month_start, time.min
        ),
        models.Sale.sale_date < datetime.combine(
            today + timedelta(days=1), time.min
        )
    ).all()

    total_revenue = sum(
        (
            Decimal(str(sale.subtotal or 0)) -
            Decimal(str(sale.discount or 0))
        )
        for sale in monthly_sales
    )

    total_transactions = len(monthly_sales)

        # =========================================
    # 1.1 COST OF GOODS SOLD (COGS)
    # =========================================

    monthly_cogs = Decimal("0")

    cogs_items_count = 0
    missing_cost_items_count = 0

    for sale in monthly_sales:

        for item in sale.items:

            purchase_price = Decimal(
                str(item.purchase_price_at_sale or 0)
            )

            quantity = Decimal(str(item.quantity or 0))

            if purchase_price > 0:

                item_cogs = purchase_price * quantity

                monthly_cogs += item_cogs

                cogs_items_count += 1

            else:

                missing_cost_items_count += 1

    average_bill_value = (
        total_revenue / total_transactions
        if total_transactions > 0
        else Decimal("0")
    )

    # =========================================
    # 1.2 ESTIMATED INVENTORY TURNOVER
    # =========================================

    # Current inventory value at purchase cost
    products = models.Product.query.filter(
        models.Product.store_id == store_id,
        models.Product.status.ilike("active")
    ).all()

    closing_inventory_value = sum(
        (
            Decimal(str(product.stock_quantity or 0)) *
            Decimal(str(product.purchase_price or 0))
        )
        for product in products
    )

    # Estimate opening stock assuming no restocking
    # or stock adjustments during the month.
    opening_inventory_value = closing_inventory_value + monthly_cogs

    average_inventory_value = (
        opening_inventory_value + closing_inventory_value
    ) / Decimal("2")

    inventory_turnover = (
        monthly_cogs / average_inventory_value
        if average_inventory_value > 0
        else Decimal("0")
    )

    # =========================================
    # 2. LOW STOCK COUNT
    # =========================================

    low_stock_count = models.Product.query.filter(
        models.Product.store_id == store_id,
        models.Product.status.ilike("active"),
        models.Product.stock_quantity <=
        models.Product.min_stock_level
    ).count()

    # ==========================================
    # LOW STOCK PRODUCTS
    # ==========================================

    low_stock_products = models.Product.query.filter(
        models.Product.store_id == store_id,
        models.Product.status.ilike("active"),
        models.Product.stock_quantity <= models.Product.min_stock_level
    ).order_by(
        models.Product.stock_quantity.asc()
    ).limit(5).all()

    low_stock_items = []

    for product in low_stock_products:

        low_stock_items.append({
            "product_name": product.product_name,
            "category": product.category or "Uncategorized",
            "stock_quantity": product.stock_quantity,
            "unit": product.unit or "units"
        })

    # =========================================
    # 3. TOP CATEGORY SHARE
    # =========================================

    category_sales = {}

    for sale in monthly_sales:

        for item in sale.items:

            product = item.product

            if not product:
                continue

            category = product.category or "Uncategorized"

            net_item_revenue = (
                Decimal(str(item.line_total or 0)) -
                Decimal(str(item.gst_amount or 0))
            )

            category_sales[category] = (
                category_sales.get(category, Decimal("0")) +
                net_item_revenue
            )

    category_total = sum(category_sales.values(), Decimal("0"))

    if category_sales and category_total > 0:

        top_category = max(
            category_sales,
            key=category_sales.get
        )

        top_category_share = (
            category_sales[top_category] /
            category_total
        ) * Decimal("100")

    else:

        top_category = None
        top_category_share = Decimal("0")

    # ==========================================
    # SALES OVERVIEW - LAST 7 DAYS
    # ==========================================

    week_start = today - timedelta(days=6)

    weekly_sales = models.Sale.query.filter(
        models.Sale.store_id == store_id,
        models.Sale.payment_status.ilike("paid"),
        models.Sale.sale_date >= datetime.combine(week_start, time.min),
        models.Sale.sale_date < datetime.combine(
            today + timedelta(days=1),
            time.min
        )
    ).all()

    # Initialize all 7 days with zero revenue
    daily_revenue = {}

    for i in range(7):
        current_date = week_start + timedelta(days=i)
        daily_revenue[current_date] = Decimal("0")

    # Calculate daily net revenue
    for sale in weekly_sales:

        sale_day = sale.sale_date.date()

        net_revenue = (
            Decimal(str(sale.subtotal or 0)) -
            Decimal(str(sale.discount or 0))
        )

        daily_revenue[sale_day] += net_revenue

    # Prepare chart data
    sales_overview = []

    for current_date, revenue in daily_revenue.items():

        sales_overview.append({
            "date": current_date.isoformat(),
            "label": current_date.strftime("%a"),
            "revenue": round(float(revenue), 2)
        })


    # ==========================================
    # RECENT SALES
    # ==========================================

    recent_sales_records = models.Sale.query.filter(
        models.Sale.store_id == store_id
    ).order_by(
        models.Sale.sale_date.desc()
    ).limit(5).all()

    recent_sales = []

    for sale in recent_sales_records:

        # Calculate total quantity of items in the sale
        total_items = sum(
            item.quantity for item in sale.items
        )

        recent_sales.append({
            "invoice_number": sale.invoice_number,
            "sale_date": sale.sale_date.strftime("%d %b %Y"),
            "customer_name": sale.customer_name or "Walk-in Customer",
            "total_items": total_items,
            "grand_total": round(float(sale.grand_total or 0), 2),
            "payment_status": sale.payment_status or "Unknown"
        })

    # =========================================
    # RESPONSE
    # =========================================

    return jsonify({
        "success": True,

        "kpis": {
            "total_revenue": round(float(total_revenue), 2),
            "average_bill_value": round(float(average_bill_value), 2),
            "low_stock_count": low_stock_count,
            "top_category": top_category,
            "top_category_share": round(float(top_category_share), 2),
            "monthly_cogs": round(float(monthly_cogs), 2),
            "cogs_items_count": cogs_items_count,
            "missing_cost_items_count": missing_cost_items_count,
            "inventory_turnover": round(float(inventory_turnover), 4),
            "average_inventory_value": round(float(average_inventory_value), 2),
            "opening_inventory_value": round(float(opening_inventory_value), 2),
            "closing_inventory_value": round(float(closing_inventory_value), 2)
        },

        "sales_overview": sales_overview,
        "low_stock_items": low_stock_items,
        "recent_sales": recent_sales
    })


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
# BILLING PAGE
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
# CREATE AND SAVE BILLING SALE
# =========================================

@app.route('/api/billing/sales', methods=['POST'])
@login_required
def create_billing_sale():

    def money(value):

        return Decimal(str(value)).quantize(
            Decimal('0.01'),
            rounding=ROUND_HALF_UP
        )

    try:

        data = request.get_json(silent=True) or {}

        # GET CURRENT USER AND STORE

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

        # CUSTOMER INFORMATION

        customer_name = (
            data.get('customer_name') or ''
        ).strip() or 'Walk-in Customer'

        customer_phone = (
            data.get('customer_phone') or ''
        ).strip()

        if customer_phone and not re.fullmatch(
            r'\d{10}',
            customer_phone
        ):

            return jsonify({
                'success': False,
                'message': 'Customer phone must contain exactly 10 digits.'
            }), 400

        # PAYMENT METHOD

        payment_method = data.get('payment_method')

        if payment_method not in ['Cash', 'UPI', 'Card']:

            return jsonify({
                'success': False,
                'message': 'Invalid payment method.'
            }), 400

        # CART VALIDATION

        items = data.get('items')

        if not isinstance(items, list) or not items:

            return jsonify({
                'success': False,
                'message': 'Your cart is empty.'
            }), 400

        quantities = {}

        for item in items:

            if not isinstance(item, dict):

                return jsonify({
                    'success': False,
                    'message': 'Invalid cart item.'
                }), 400

            try:

                product_id = int(item.get('product_id'))
                quantity = int(item.get('quantity'))

            except (TypeError, ValueError):

                return jsonify({
                    'success': False,
                    'message': 'Invalid product or quantity.'
                }), 400

            if product_id <= 0 or quantity <= 0:

                return jsonify({
                    'success': False,
                    'message': 'Product IDs and quantities must be positive.'
                }), 400

            quantities[product_id] = (
                quantities.get(product_id, 0) + quantity
            )

        # DISCOUNT VALIDATION

        discount_type = data.get(
            'discount_type',
            'percent'
        )

        if discount_type not in ['percent', 'flat']:

            return jsonify({
                'success': False,
                'message': 'Invalid discount type.'
            }), 400

        try:

            discount_value = Decimal(
                str(data.get('discount_value', 0))
            )

        except (InvalidOperation, TypeError, ValueError):

            return jsonify({
                'success': False,
                'message': 'Invalid discount value.'
            }), 400

        if (
            not discount_value.is_finite()
            or discount_value < 0
        ):

            return jsonify({
                'success': False,
                'message': 'Discount must be a valid non-negative number.'
            }), 400

        if (
            discount_type == 'percent'
            and discount_value > 100
        ):

            return jsonify({
                'success': False,
                'message': 'Percentage discount cannot exceed 100%.'
            }), 400

        # FETCH PRODUCTS FROM THIS STORE

        product_ids = list(quantities.keys())

        products = models.Product.query.filter(
            models.Product.store_id == store_id,
            models.Product.id.in_(product_ids)
        ).with_for_update().all()

        product_map = {
            product.id: product
            for product in products
        }

        if len(product_map) != len(product_ids):

            return jsonify({
                'success': False,
                'message': 'One or more products were not found in your store.'
            }), 404

        # CHECK STOCK AND CALCULATE SUBTOTAL

        subtotal = Decimal('0.00')

        sale_items_data = []

        for product_id, quantity in quantities.items():

            product = product_map[product_id]

            if (product.status or '').lower() != 'active':

                return jsonify({
                    'success': False,
                    'message': f'{product.product_name} is inactive.'
                }), 400

            if product.stock_quantity < quantity:

                return jsonify({
                    'success': False,
                    'message': (
                        f'Insufficient stock for {product.product_name}. '
                        f'Available: {product.stock_quantity}.'
                    )
                }), 400

            unit_price = money(product.selling_price)

            gst_rate = Decimal(
                str(product.gst or 0)
            )

            if (
                not gst_rate.is_finite()
                or gst_rate < 0
                or gst_rate > 100
            ):

                return jsonify({
                    'success': False,
                    'message': f'Invalid GST rate for {product.product_name}.'
                }), 400

            item_subtotal = unit_price * quantity

            subtotal += item_subtotal

            sale_items_data.append({

                'product' : product,
                'quantity': quantity,

                'unit_price': unit_price,

                # Store purchase price at the time of sale
                'purchase_price_at_sale': money(product.purchase_price),

                'gst_rate': gst_rate,
                'item_subtotal': item_subtotal

            })

        subtotal = money(subtotal)

        # CALCULATE DISCOUNT

        if discount_type == 'percent':

            discount = (
                subtotal * discount_value / Decimal('100')
            )

        else:

            discount = min(
                discount_value,
                subtotal
            )

        discount = money(discount)

        # CALCULATE GST AFTER DISCOUNT

        total_gst = Decimal('0.00')

        for item_data in sale_items_data:

            item_subtotal = item_data['item_subtotal']

            if subtotal > 0:

                item_discount = (
                    discount * item_subtotal / subtotal
                )

            else:

                item_discount = Decimal('0.00')

            taxable_amount = (
                item_subtotal - item_discount
            )

            item_gst = money(
                taxable_amount
                * item_data['gst_rate']
                / Decimal('100')
            )

            item_data['gst_amount'] = item_gst

            item_data['line_total'] = (
                money(taxable_amount) + item_gst
            )

            total_gst += item_gst

        total_gst = money(total_gst)

        grand_total = money(
            subtotal - discount + total_gst
        )

        # GENERATE INVOICE NUMBER

        today = datetime.now().strftime('%Y%m%d')

        while True:

            invoice_number = (
                f'GL-{today}-{random.randint(100000, 999999)}'
            )

            existing_invoice = models.Sale.query.filter_by(
                store_id=store_id,
                invoice_number=invoice_number
            ).first()

            if not existing_invoice:
                break

        # CREATE SALE RECORD

        sale = models.Sale(

            invoice_number=invoice_number,

            customer_name=customer_name,
            customer_phone=customer_phone or None,

            subtotal=subtotal,
            discount=discount,
            gst_amount=total_gst,
            grand_total=grand_total,

            payment_method=payment_method,
            payment_status='Paid',

            store_id=store_id,
            sale_date=datetime.now()

        )

        db.session.add(sale)

        # SAVE SALE ITEMS AND REDUCE STOCK

        for item_data in sale_items_data:

            product = item_data['product']

            sale_item = models.SaleItem(

                    sale=sale,
                    product=product,

                    product_name=product.product_name,
                    sku=product.sku,

                    quantity=item_data['quantity'],

                    unit_price=item_data['unit_price'],

                    # Historical purchase price snapshot
                    purchase_price_at_sale=item_data['purchase_price_at_sale'],

                    gst_rate=item_data['gst_rate'],
                    gst_amount=item_data['gst_amount'],

                    line_total=item_data['line_total']

                )   

            db.session.add(sale_item)

            product.stock_quantity -= item_data['quantity']

        # SAVE EVERYTHING

        db.session.commit()

        return jsonify({

            'success': True,
            'message': 'Sale completed successfully.',

            'invoice_number': invoice_number,
            'sale_id': sale.id,

            'subtotal': float(subtotal),
            'discount': float(discount),
            'gst_amount': float(total_gst),
            'grand_total': float(grand_total)

        }), 201

    except Exception:

        db.session.rollback()

        app.logger.exception(
            'Billing sale creation failed.'
        )

        return jsonify({

            'success': False,
            'message': 'Unable to complete the sale. No changes were saved.'

        }), 500


# =========================================
# REPORTS PAGE
# =========================================

@app.route('/reports')
@login_required
def reports():

    return render_template('reports.html')


# =========================================
# REVENUE ANALYSIS API
# =========================================

@app.route('/api/reports/revenue', methods=['GET'])
@login_required
def get_revenue_report():

    # GET CURRENT USER AND STORE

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

    # READ DATE FILTERS

    today = date.today()

    start_date_text = request.args.get('start_date')
    end_date_text = request.args.get('end_date')

    try:

        end_date = (
            date.fromisoformat(end_date_text)
            if end_date_text
            else today
        )

        start_date = (
            date.fromisoformat(start_date_text)
            if start_date_text
            else end_date - timedelta(days=29)
        )

    except ValueError:

        return jsonify({
            'success': False,
            'message': 'Invalid date format. Please use YYYY-MM-DD.'
        }), 400

    if start_date > end_date:

        return jsonify({
            'success': False,
            'message': 'Start date cannot be after end date.'
        }), 400

    if end_date > today:

        return jsonify({
            'success': False,
            'message': 'End date cannot be in the future.'
        }), 400

    # CALCULATE PREVIOUS DATE RANGE

    period_days = (
        end_date - start_date
    ).days + 1

    previous_end_date = (
        start_date - timedelta(days=1)
    )

    previous_start_date = (
        previous_end_date - timedelta(days=period_days - 1)
    )

    # FETCH PAID SALES

    def fetch_paid_sales(first_date, last_date):

        start_datetime = datetime.combine(
            first_date,
            time.min
        )

        end_datetime = datetime.combine(
            last_date + timedelta(days=1),
            time.min
        )

        return models.Sale.query.filter(

            models.Sale.store_id == store_id,

            db.func.lower(
                models.Sale.payment_status
            ) == 'paid',

            models.Sale.sale_date >= start_datetime,

            models.Sale.sale_date < end_datetime

        ).order_by(
            models.Sale.sale_date.asc()
        ).all()

    current_sales = fetch_paid_sales(
        start_date,
        end_date
    )

    previous_sales = fetch_paid_sales(
        previous_start_date,
        previous_end_date
    )

    # CALCULATE NET REVENUE
    # Net Revenue = Subtotal - Discount
    # GST is excluded.

    def calculate_net_revenue(sale):

        return (
            float(sale.subtotal or 0)
            - float(sale.discount or 0)
        )

    current_revenue = sum(
        calculate_net_revenue(sale)
        for sale in current_sales
    )

    previous_revenue = sum(
        calculate_net_revenue(sale)
        for sale in previous_sales
    )

    # CALCULATE REVENUE GROWTH

    if previous_revenue > 0:

        revenue_growth = (
            (current_revenue - previous_revenue)
            / previous_revenue
        ) * 100

    elif current_revenue > 0:

        revenue_growth = 100

    else:

        revenue_growth = 0

    # BUILD DAILY REVENUE DATA

    def build_daily_data(sales, first_date, last_date):

        daily_totals = {}

        for sale in sales:

            sale_day = sale.sale_date.date()

            daily_totals[sale_day] = (
                daily_totals.get(sale_day, 0)
                + calculate_net_revenue(sale)
            )

        daily_data = []

        current_day = first_date

        while current_day <= last_date:

            daily_data.append({

                'date': current_day.isoformat(),

                'revenue': round(
                    daily_totals.get(current_day, 0),
                    2
                )

            })

            current_day += timedelta(days=1)

        return daily_data

    current_daily_data = build_daily_data(
        current_sales,
        start_date,
        end_date
    )

    previous_daily_data = build_daily_data(
        previous_sales,
        previous_start_date,
        previous_end_date
    )

    # FIND HIGHEST AND LOWEST REVENUE DAYS

    days_with_sales = [

        item
        for item in current_daily_data
        if item['revenue'] > 0

    ]

    if days_with_sales:

        highest_day = max(
            days_with_sales,
            key=lambda item: item['revenue']
        )

        lowest_day = min(
            days_with_sales,
            key=lambda item: item['revenue']
        )

    else:

        highest_day = None
        lowest_day = None

    # CALCULATE GST AND TOTAL COLLECTIONS

    total_gst = sum(
        float(sale.gst_amount or 0)
        for sale in current_sales
    )

    total_collected = sum(
        float(sale.grand_total or 0)
        for sale in current_sales
    )

    # RETURN REPORT DATA

    return jsonify({

        'success': True,

        'date_range': {

            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat()

        },

        'previous_date_range': {

            'start_date': previous_start_date.isoformat(),
            'end_date': previous_end_date.isoformat()

        },

        'summary': {

            'total_revenue': round(
                current_revenue,
                2
            ),

            'previous_revenue': round(
                previous_revenue,
                2
            ),

            'revenue_growth': round(
                revenue_growth,
                2
            ),

            'total_gst': round(
                total_gst,
                2
            ),

            'total_collected': round(
                total_collected,
                2
            ),

            'total_transactions': len(current_sales)

        },

        'highest_revenue_day': highest_day,

        'lowest_revenue_day': lowest_day,

        'daily_data': current_daily_data,

        'previous_daily_data': previous_daily_data

    }), 200


# =========================================
# PRODUCT PERFORMANCE API
# =========================================

@app.route('/api/reports/products', methods=['GET'])
@login_required
def get_product_performance():

    # GET CURRENT USER AND STORE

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

    # READ DATE FILTERS

    today = date.today()

    start_date_text = request.args.get('start_date')
    end_date_text = request.args.get('end_date')

    try:

        end_date = (
            date.fromisoformat(end_date_text)
            if end_date_text
            else today
        )

        start_date = (
            date.fromisoformat(start_date_text)
            if start_date_text
            else end_date - timedelta(days=29)
        )

    except ValueError:

        return jsonify({
            'success': False,
            'message': 'Invalid date format. Please use YYYY-MM-DD.'
        }), 400

    if start_date > end_date:

        return jsonify({
            'success': False,
            'message': 'Start date cannot be after end date.'
        }), 400

    if end_date > today:

        return jsonify({
            'success': False,
            'message': 'End date cannot be in the future.'
        }), 400

    start_datetime = datetime.combine(
        start_date,
        time.min
    )

    end_datetime = datetime.combine(
        end_date + timedelta(days=1),
        time.min
    )

    # FETCH PRODUCT PERFORMANCE

    try:

        product_results = (

            db.session.query(

                models.SaleItem.product_id,

                models.SaleItem.product_name,

                models.SaleItem.sku,

                db.func.sum(
                    models.SaleItem.quantity
                ).label('units_sold'),

                db.func.sum(
                    models.SaleItem.line_total -
                    models.SaleItem.gst_amount
                ).label('revenue')

            )

            .join(
                models.Sale,
                models.SaleItem.sale_id == models.Sale.id
            )

            .filter(

                models.Sale.store_id == store_id,

                db.func.lower(
                    models.Sale.payment_status
                ) == 'paid',

                models.Sale.sale_date >= start_datetime,

                models.Sale.sale_date < end_datetime

            )

            .group_by(

                models.SaleItem.product_id,

                models.SaleItem.product_name,

                models.SaleItem.sku

            )

            .order_by(

                db.func.sum(
                    models.SaleItem.quantity
                ).desc(),

                db.func.sum(
                    models.SaleItem.line_total -
                    models.SaleItem.gst_amount
                ).desc()

            )

            .all()

        )

        # FORMAT PRODUCT DATA

        products = []

        for item in product_results:

            products.append({

                'product_id': item.product_id,

                'product_name': item.product_name,

                'sku': item.sku,

                'units_sold': int(
                    item.units_sold or 0
                ),

                'revenue': round(
                    float(item.revenue or 0),
                    2
                )

            })

        # CALCULATE SUMMARY

        total_units_sold = sum(
            product['units_sold']
            for product in products
        )

        total_revenue = sum(
            product['revenue']
            for product in products
        )

        # TOP 10 PRODUCTS

        top_products = products[:10]

        # LEAST SELLING PRODUCTS

        least_selling_products = sorted(

            products,

            key=lambda product: (
                product['units_sold'],
                product['revenue']
            )

        )[:5]

        # RETURN RESPONSE

        return jsonify({

            'success': True,

            'date_range': {

                'start_date': start_date.isoformat(),

                'end_date': end_date.isoformat()

            },

            'summary': {

                'total_units_sold': total_units_sold,

                'total_revenue': round(
                    total_revenue,
                    2
                ),

                'products_analyzed': len(products)

            },

            'products': products,

            'top_products': top_products,

            'least_selling_products': least_selling_products

        }), 200

    except Exception:

        db.session.rollback()

        app.logger.exception(
            'Product Performance report generation failed.'
        )

        return jsonify({

            'success': False,

            'message': 'Unable to generate product performance report.'

        }), 500

    
# =========================================
# CATEGORY ANALYSIS API
# =========================================

@app.route('/api/reports/categories', methods=['GET'])
@login_required
def get_category_analysis():

    # GET CURRENT USER AND STORE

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

    # READ DATE FILTERS

    today = date.today()

    start_date_text = request.args.get('start_date')
    end_date_text = request.args.get('end_date')

    try:

        end_date = (
            date.fromisoformat(end_date_text)
            if end_date_text
            else today
        )

        start_date = (
            date.fromisoformat(start_date_text)
            if start_date_text
            else end_date - timedelta(days=29)
        )

    except ValueError:

        return jsonify({
            'success': False,
            'message': 'Invalid date format. Please use YYYY-MM-DD.'
        }), 400

    if start_date > end_date:

        return jsonify({
            'success': False,
            'message': 'Start date cannot be after end date.'
        }), 400

    if end_date > today:

        return jsonify({
            'success': False,
            'message': 'End date cannot be in the future.'
        }), 400

    # PREPARE DATE RANGE

    start_datetime = datetime.combine(
        start_date,
        time.min
    )

    end_datetime = datetime.combine(
        end_date + timedelta(days=1),
        time.min
    )

    # FETCH CATEGORY PERFORMANCE

    try:

        category_results = (

            db.session.query(

                models.Product.category.label('category'),

                db.func.sum(
                    models.SaleItem.quantity
                ).label('units_sold'),

                db.func.sum(
                    models.SaleItem.line_total
                    - models.SaleItem.gst_amount
                ).label('revenue')

            )

            .join(
                models.SaleItem,
                models.SaleItem.product_id == models.Product.id
            )

            .join(
                models.Sale,
                models.Sale.id == models.SaleItem.sale_id
            )

            .filter(

                models.Sale.store_id == store_id,

                models.Product.store_id == store_id,

                db.func.lower(
                    models.Sale.payment_status
                ) == 'paid',

                models.Sale.sale_date >= start_datetime,

                models.Sale.sale_date < end_datetime

            )

            .group_by(
                models.Product.category
            )

            .order_by(
                db.func.sum(
                    models.SaleItem.line_total
                    - models.SaleItem.gst_amount
                ).desc()
            )

            .all()

        )

        # FORMAT CATEGORY DATA

        categories = []

        for item in category_results:

            categories.append({

                'category': item.category,

                'units_sold': int(
                    item.units_sold or 0
                ),

                'revenue': round(
                    float(item.revenue or 0),
                    2
                )

            })

        # CALCULATE SUMMARY

        total_categories = len(categories)

        total_units_sold = sum(
            category['units_sold']
            for category in categories
        )

        total_revenue = sum(
            category['revenue']
            for category in categories
        )

        # IDENTIFY BEST AND WEAKEST CATEGORIES

        best_category = (
            categories[0]
            if categories
            else None
        )

        weakest_category = (
            categories[-1]
            if categories
            else None
        )

        # RETURN CATEGORY REPORT

        return jsonify({

            'success': True,

            'date_range': {

                'start_date': start_date.isoformat(),

                'end_date': end_date.isoformat()

            },

            'summary': {

                'total_categories': total_categories,

                'total_units_sold': total_units_sold,

                'total_revenue': round(
                    total_revenue,
                    2
                )

            },

            'best_category': best_category,

            'weakest_category': weakest_category,

            'categories': categories

        }), 200

    except Exception:

        db.session.rollback()

        app.logger.exception(
            'Category Analysis report generation failed.'
        )

        return jsonify({

            'success': False,

            'message': 'Unable to generate category analysis report.'

        }), 500


# =========================================
# PAYMENT ANALYSIS API
# =========================================

@app.route("/api/reports/payments", methods=["GET"])
@login_required
def get_payment_analysis():

    try:
        user = models.User.query.get(session["user_id"])

        if not user or not user.store:
            return jsonify({
                "success": False,
                "message": "Store information not found."
            }), 404

        store_id = user.store.id

        # ---------------------------------
        # 1. DATE FILTERS
        # ---------------------------------

        today = date.today()

        start_date_value = request.args.get("start_date")
        end_date_value = request.args.get("end_date")

        try:
            end_date = (
                date.fromisoformat(end_date_value)
                if end_date_value else today
            )

            start_date = (
                date.fromisoformat(start_date_value)
                if start_date_value
                else end_date - timedelta(days=29)
            )

        except ValueError:
            return jsonify({
                "success": False,
                "message": "Invalid date format. Use YYYY-MM-DD."
            }), 400

        if start_date > end_date:
            return jsonify({
                "success": False,
                "message": "Start date cannot be after end date."
            }), 400

        if end_date > today:
            return jsonify({
                "success": False,
                "message": "End date cannot be in the future."
            }), 400

        # ---------------------------------
        # 2. FETCH PAID SALES
        # ---------------------------------

        start_datetime = datetime.combine(start_date, time.min)
        end_datetime = datetime.combine(
            end_date + timedelta(days=1),
            time.min
        )

        sales = models.Sale.query.filter(
            models.Sale.store_id == store_id,
            db.func.lower(models.Sale.payment_status) == "paid",
            models.Sale.sale_date >= start_datetime,
            models.Sale.sale_date < end_datetime
        ).all()

        # ---------------------------------
        # 3. INITIALIZE PAYMENT METHODS
        # ---------------------------------

        payment_methods = {
            "Cash": {
                "method": "Cash",
                "transactions": 0,
                "revenue": 0.0
            },
            "UPI": {
                "method": "UPI",
                "transactions": 0,
                "revenue": 0.0
            },
            "Card": {
                "method": "Card",
                "transactions": 0,
                "revenue": 0.0
            }
        }

        # ---------------------------------
        # 4. CALCULATE PAYMENT TOTALS
        # ---------------------------------
        for sale in sales:

            method_value = (sale.payment_method or "").strip().upper()

            if method_value == "UPI":
                method = "UPI"

            elif method_value == "CASH":
                method = "Cash"

            elif method_value == "CARD":
                method = "Card"


            else:
                continue

            payment_methods[method]["transactions"] += 1

            payment_methods[method]["revenue"] += float(
                sale.grand_total or 0
            )


        # ---------------------------------
        # 5. CALCULATE CONTRIBUTIONS
        # ---------------------------------

        total_revenue = sum(
            payment["revenue"]
            for payment in payment_methods.values()
        )

        total_transactions = sum(
            payment["transactions"]
            for payment in payment_methods.values()
        )

        payment_data = []

        for payment in payment_methods.values():

            payment["contribution"] = (
                (payment["revenue"] / total_revenue) * 100
                if total_revenue > 0 else 0
            )

            payment["revenue"] = round(payment["revenue"], 2)
            payment["contribution"] = round(
                payment["contribution"], 2
            )

            payment_data.append(payment)

        # ---------------------------------
        # 6. RETURN RESPONSE
        # ---------------------------------

        return jsonify({
            "success": True,

            "date_range": {
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat()
            },

            "summary": {
                "total_revenue": round(total_revenue, 2),
                "total_transactions": total_transactions
            },

            "payment_methods": payment_data
        }), 200

    except Exception:
        db.session.rollback()

        app.logger.exception(
            "Payment Analysis API Error"
        )

        return jsonify({
            "success": False,
            "message": "Unable to generate payment analysis."
        }), 500   



# =========================================
# DETAILED SALES REPORT API
# =========================================

@app.route("/api/reports/sales", methods=["GET"])
@login_required
def get_detailed_sales_report():

    try:
        user = models.User.query.get(session["user_id"])

        if not user or not user.store:
            return jsonify({
                "success": False,
                "message": "Store information not found."
            }), 404

        store_id = user.store.id

        # ---------------------------------
        # 1. DATE FILTERS
        # ---------------------------------

        today = date.today()

        start_date_value = request.args.get("start_date")
        end_date_value = request.args.get("end_date")

        try:
            # Both dates are optional.
            # If neither is provided, fetch all paid sales.

            start_date = (
                date.fromisoformat(start_date_value)
                if start_date_value else None
            )

            end_date = (
                date.fromisoformat(end_date_value)
                if end_date_value else None
            )

        except ValueError:
            return jsonify({
                "success": False,
                "message": "Invalid date format. Use YYYY-MM-DD."
            }), 400

        if start_date and end_date and start_date > end_date:
            return jsonify({
                "success": False,
                "message": "Start date cannot be after end date."
            }), 400

        if end_date and end_date > today:
            return jsonify({
                "success": False,
                "message": "End date cannot be in the future."
            }), 400

        # ---------------------------------
        # 2. FETCH PAID SALES
        # ---------------------------------

        sales_query = models.Sale.query.filter(
            models.Sale.store_id == store_id,
            db.func.lower(models.Sale.payment_status) == "paid"
        )

        if start_date:
            start_datetime = datetime.combine(
                start_date,
                time.min
            )

            sales_query = sales_query.filter(
                models.Sale.sale_date >= start_datetime
            )

        if end_date:
            end_datetime = datetime.combine(
                end_date + timedelta(days=1),
                time.min
            )

            sales_query = sales_query.filter(
                models.Sale.sale_date < end_datetime
            )

        sales = sales_query.order_by(
            models.Sale.sale_date.desc()
        ).all()

        # ---------------------------------
        # 3. PREPARE SALES DATA
        # ---------------------------------

        sales_data = []

        total_revenue = 0.0

        for sale in sales:

            grand_total = float(sale.grand_total or 0)

            total_revenue += grand_total

            sales_data.append({
                "invoice_number": sale.invoice_number,

                "sale_date": (
                    sale.sale_date.strftime("%Y-%m-%d")
                    if sale.sale_date else None
                ),

                "customer_name": sale.customer_name or "Walk-in Customer",

                "customer_phone": sale.customer_phone or "",

                "payment_method": sale.payment_method or "Unknown",

                "grand_total": round(grand_total, 2),

                "payment_status": sale.payment_status
            })

        # ---------------------------------
        # 4. RETURN RESPONSE
        # ---------------------------------

        return jsonify({
            "success": True,

            "date_range": {
                "start_date": (
                    start_date.isoformat() if start_date else None
                ),
                "end_date": (
                    end_date.isoformat() if end_date else None
                )
            },

            "summary": {
                "total_transactions": len(sales_data),
                "total_revenue": round(total_revenue, 2)
            },

            "sales": sales_data

        }), 200

    except Exception:
        db.session.rollback()

        app.logger.exception(
            "Detailed Sales Report API Error"
        )

        return jsonify({
            "success": False,
            "message": "Unable to generate detailed sales report."
        }), 500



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

    # ADD SUPPLIER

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

    # FETCH SUPPLIERS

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

    # COUNT PRODUCTS FOR EACH SUPPLIER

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

    # RETURN JSON FOR JAVASCRIPT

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

    # RETURN HTML PAGE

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
