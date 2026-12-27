
from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    flash,
    session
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

# Connect SQLAlchemy with Flask
db.init_app(app)


# =========================================
# HELPER FUNCTIONS
# =========================================

def generate_username(full_name):

    # Convert name to lowercase
    name = full_name.lower()

    # Remove spaces and special characters
    name = re.sub(r'[^a-z0-9]', '', name)

    # Generate a unique username
    while True:

        number = random.randint(1000, 9999)

        username = f"{name}{number}"

        # Check whether username already exists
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

    # Redirect already logged-in users
    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    if request.method == 'POST':

        # Get login details
        login_input = request.form.get('username', '').strip()
        password = request.form.get('password', '')

        # Check empty fields
        if not login_input or not password:
            flash('Please enter your username/email and password.', 'error')
            return redirect(url_for('login'))

        # Find user by username OR email
        user = models.User.query.filter(
            db.or_(
                models.User.username == login_input,
                models.User.email == login_input.lower()
            )
        ).first()

        # Verify password
        if user and check_password_hash(user.password_hash, password):

            # Clear previous session information
            session.clear()

            # Store logged-in user information
            session['user_id'] = user.id
            session['username'] = user.username
            session['full_name'] = user.full_name

            flash(f'Welcome back, {user.full_name}!', 'success')

            return redirect(url_for('dashboard'))

        flash('Invalid username/email or password.', 'error')

        return redirect(url_for('login'))

    return render_template('index.html')


# =========================================
# REGISTRATION
# =========================================

@app.route('/register', methods=['GET', 'POST'])
def register():

    # If user is already logged in
    if 'user_id' in session:
        return redirect(url_for('dashboard'))

    # When registration form is submitted
    if request.method == 'POST':

        # Get form data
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

        # Check required fields
        if not all([
            store_name, store_type, store_phone, store_address,
            owner_name, email, owner_phone, password,
            confirm_password
        ]):
            flash('Please fill in all required fields.', 'error')
            return redirect(url_for('register'))

        # Check terms acceptance
        if terms != 'accepted':
            flash('Please accept the Terms and Conditions.', 'error')
            return redirect(url_for('register'))

        # Check phone numbers
        if not re.fullmatch(r'[0-9]{10}', store_phone):
            flash('Please enter a valid store phone number.', 'error')
            return redirect(url_for('register'))

        if not re.fullmatch(r'[0-9]{10}', owner_phone):
            flash('Please enter a valid owner phone number.', 'error')
            return redirect(url_for('register'))

        # Check password length
        if len(password) < 8:
            flash('Password must contain at least 8 characters.', 'error')
            return redirect(url_for('register'))

        # Check password confirmation
        if password != confirm_password:
            flash('Passwords do not match.', 'error')
            return redirect(url_for('register'))

        # Check whether email already exists
        existing_user = models.User.query.filter_by(
            email=email
        ).first()

        if existing_user:
            flash('An account with this email already exists.', 'error')
            return redirect(url_for('register'))

        # Generate unique username
        username = generate_username(owner_name)

        # Hash the password
        password_hash = generate_password_hash(password)

        try:

            # Create User object
            new_user = models.User(
                full_name=owner_name,
                username=username,
                email=email,
                phone=owner_phone,
                password_hash=password_hash
            )

            # Create Store object
            new_store = models.Store(
                store_name=store_name,
                store_type=store_type,
                store_phone=store_phone,
                store_address=store_address
            )

            # Connect store with its owner
            new_user.store = new_store

            # Save both records together
            db.session.add(new_user)
            db.session.commit()

            # Start user session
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

    # Get the currently logged-in user
    user = db.session.get(models.User, session['user_id'])

    # Check whether the user record exists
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

    # Get the currently logged-in user
    user = db.session.get(models.User, session['user_id'])

    # Check whether the user exists
    if not user:

        session.clear()

        flash(
            'Your account could not be found. Please log in again.',
            'error'
        )

        return redirect(url_for('login'))

    # Get the store associated with this user
    store = user.store

    # Check whether the store exists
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

    # Get the logged-in user
    user = db.session.get(models.User, session['user_id'])

    if not user:

        session.clear()

        flash(
            'Your account could not be found. Please log in again.',
            'error'
        )

        return redirect(url_for('login'))

    # Get the associated store
    store = user.store

    if not store:

        flash(
            'No store information was found for your account.',
            'error'
        )

        return redirect(url_for('dashboard'))

    if request.method == 'POST':

        # =====================================
        # GET PERSONAL INFORMATION
        # =====================================

        full_name = request.form.get('full_name', '').strip()
        email = request.form.get('email', '').strip().lower()
        phone = request.form.get('phone', '').strip()

        # =====================================
        # GET STORE INFORMATION
        # =====================================

        store_name = request.form.get('store_name', '').strip()
        store_type = request.form.get('store_type', '').strip()
        store_phone = request.form.get('store_phone', '').strip()
        store_address = request.form.get('store_address', '').strip()

        # =====================================
        # GET PASSWORD INFORMATION
        # =====================================

        current_password = request.form.get('current_password', '')
        new_password = request.form.get('new_password', '')
        confirm_password = request.form.get('confirm_password', '')

        # =====================================
        # 1. VALIDATE REQUIRED FIELDS
        # =====================================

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

        # =====================================
        # 2. VALIDATE PHONE NUMBERS
        # =====================================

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

        # =====================================
        # 3. CHECK DUPLICATE EMAIL
        # =====================================

        elif models.User.query.filter(
            models.User.email == email,
            models.User.id != user.id
        ).first():

            flash(
                'This email address is already registered.',
                'error'
            )

        # =====================================
        # 4. VALIDATE PASSWORD CHANGE
        # =====================================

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

                # Update personal information
                user.full_name = full_name
                user.email = email
                user.phone = phone

                # Update store information
                store.store_name = store_name
                store.store_type = store_type
                store.store_phone = store_phone
                store.store_address = store_address

                # Hash and update new password
                user.password_hash = generate_password_hash(
                    new_password
                )

                try:

                    db.session.commit()

                    # Update session information
                    session['full_name'] = user.full_name
                    session['username'] = user.username

                    flash(
                        'Account and store information updated successfully!',
                        'success'
                    )

                    return redirect(url_for('account_settings'))

                except Exception as e:

                    db.session.rollback()

                    print("Account Settings Error:", e)

                    flash(
                        'Something went wrong while updating your information.',
                        'error'
                    )

        else:

            # Update personal information
            user.full_name = full_name
            user.email = email
            user.phone = phone

            # Update store information
            store.store_name = store_name
            store.store_type = store_type
            store.store_phone = store_phone
            store.store_address = store_address

            try:

                db.session.commit()

                # Update session information
                session['full_name'] = user.full_name
                session['username'] = user.username

                flash(
                    'Account and store information updated successfully!',
                    'success'
                )

                return redirect(url_for('account_settings'))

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
# PRODUCTS
# =========================================

@app.route('/products', methods=['GET', 'POST'])
@login_required
def products():

    # Get logged-in user
    user = db.session.get(models.User, session['user_id'])

    if not user:
        session.clear()
        flash('Please log in again.', 'error')
        return redirect(url_for('login'))

    # Get user's store
    store = user.store

    if not store:
        flash('No store is linked to your account.', 'error')
        return redirect(url_for('dashboard'))

    # =====================================
    # ADD PRODUCT
    # =====================================

    if request.method == 'POST':

        product_name = request.form.get('product_name', '').strip()
        sku = request.form.get('sku', '').strip().upper()
        category = request.form.get('category', '').strip()

        purchase_price = request.form.get('purchase_price', '').strip()
        selling_price = request.form.get('selling_price', '').strip()

        stock_quantity = request.form.get('stock_quantity', '').strip()
        min_stock_level = request.form.get('min_stock_level', '').strip()

        expiry_date = request.form.get('expiry_date', '').strip()
        supplier_id = request.form.get('supplier_id', '').strip()

        # Check required fields
        if not all([
            product_name,
            sku,
            category,
            purchase_price,
            selling_price,
            stock_quantity,
            min_stock_level
        ]):
            flash('Please fill in all required product fields.', 'error')
            return redirect(url_for('products'))

        # Validate prices
        try:
            purchase_price = Decimal(purchase_price)
            selling_price = Decimal(selling_price)

            if not purchase_price.is_finite() or not selling_price.is_finite():
                raise InvalidOperation

            if purchase_price < 0 or selling_price < 0:
                raise InvalidOperation

        except (InvalidOperation, ValueError):
            flash('Please enter valid non-negative product prices.', 'error')
            return redirect(url_for('products'))

        # Validate stock quantities
        try:
            stock_quantity = int(stock_quantity)
            min_stock_level = int(min_stock_level)

            if stock_quantity < 0 or min_stock_level < 0:
                raise ValueError

        except ValueError:
            flash('Stock quantities must be non-negative whole numbers.', 'error')
            return redirect(url_for('products'))

        # Validate expiry date
        parsed_expiry_date = None

        if expiry_date:
            try:
                parsed_expiry_date = date.fromisoformat(expiry_date)

            except ValueError:
                flash('Please enter a valid expiry date.', 'error')
                return redirect(url_for('products'))

        # Check duplicate SKU within this store
        existing_product = models.Product.query.filter_by(
            store_id=store.id,
            sku=sku
        ).first()

        if existing_product:
            flash('A product with this SKU already exists.', 'error')
            return redirect(url_for('products'))

        # Validate supplier belongs to this store
        selected_supplier = None

        if supplier_id:
            try:
                supplier_id = int(supplier_id)

                selected_supplier = models.Supplier.query.filter_by(
                    id=supplier_id,
                    store_id=store.id
                ).first()

            except ValueError:
                selected_supplier = None

            if not selected_supplier:
                flash('Please select a valid supplier.', 'error')
                return redirect(url_for('products'))

        # Create product
        new_product = models.Product(
            product_name=product_name,
            sku=sku,
            category=category,
            purchase_price=purchase_price,
            selling_price=selling_price,
            stock_quantity=stock_quantity,
            min_stock_level=min_stock_level,
            expiry_date=parsed_expiry_date,
            store_id=store.id,
            supplier=selected_supplier
        )

        try:
            db.session.add(new_product)
            db.session.commit()

            flash('Product added successfully!', 'success')

        except Exception as e:
            db.session.rollback()

            print('Add Product Error:', e)

            flash('Something went wrong while adding the product.', 'error')

        return redirect(url_for('products'))

    # =====================================
    # DISPLAY PRODUCTS
    # =====================================

    product_list = models.Product.query.filter_by(
        store_id=store.id
    ).order_by(
        models.Product.created_at.desc()
    ).all()

    return render_template(
        'products.html',
        products=product_list
    )

# =========================================
# BILLING
# =========================================

# Both URLs will open the same billing page

@app.route('/billing')
@app.route('/billings')
@login_required
def billings():
    return render_template('billings.html')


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

@app.route('/suppliers')
@login_required
def suppliers():
    return render_template('suppliers.html')


# =========================================
# LOGOUT
# =========================================

@app.route('/logout')
@login_required
def logout():

    # Remove all session information
    session.clear()

    flash('You have been logged out successfully.', 'success')

    return redirect(url_for('login'))


# =========================================
# APPLICATION START
# =========================================

if __name__ == '__main__':

    with app.app_context():
        db.create_all()

    app.run(debug=True)
