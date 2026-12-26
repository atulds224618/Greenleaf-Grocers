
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

app = Flask(__name__)

app.secret_key = os.environ.get(
    'SECRET_KEY',
    'greenleaf-development-secret-key'
)

# SQLite database configuration
basedir = os.path.abspath(os.path.dirname(__file__))

app.config['SQLALCHEMY_DATABASE_URI'] = (
    'sqlite:///' + os.path.join(basedir, 'greenleaf.db')
)

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Connect SQLAlchemy with Flask
db.init_app(app)

def generate_username(full_name):

    #Convert name to lowercase
    name = full_name.lower()

    #Remove spaces and special characters
    name = re.sub(r'[^a-z0-9]','', name)

    #Generate a unique username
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


@app.route('/')
def home():
    return render_template('Home.html')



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

            session.clear()

            session['user_id'] = user.id
            session['username'] = user.username

            flash(f'Welcome back, {user.full_name}!', 'success')

            return redirect(url_for('dashboard'))

        flash('Invalid username/email or password.', 'error')

        return redirect(url_for('login'))

    return render_template('index.html')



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


@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html')


@app.route('/products')
@login_required
def products():
    return render_template('products.html')


# Billing page
# Both URLs will open the same billing page
@app.route('/billing')
@app.route('/billings')
@login_required
def billings():
    return render_template('billings.html')


@app.route("/reports")
@login_required
def reports():
    return render_template("reports.html")


@app.route("/suppliers")
@login_required
def suppliers():
    return render_template("suppliers.html")



@app.route('/logout')
@login_required
def logout():

    # Remove all session information
    session.clear()

    flash('You have been logged out successfully.', 'success')

    return redirect(url_for('login'))



if __name__ == '__main__':

    with app.app_context():
        db.create_all()

    app.run(debug=True)