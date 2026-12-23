from flask import Flask, render_template

app = Flask(__name__)


@app.route('/')
def home():
    return render_template('Home.html')


@app.route('/login')
def login():
    return render_template('index.html')


@app.route('/register')
def register():
    return render_template('register.html')


@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')


@app.route('/products')
def products():
    return render_template('products.html')


# Billing page
# Both URLs will open the same billing page
@app.route('/billing')
@app.route('/billings')
def billings():
    return render_template('billings.html')



@app.route("/reports")
def reports():
    return render_template("reports.html")


@app.route("/suppliers")
def suppliers():
    return render_template("suppliers.html")


if __name__ == '__main__':
    app.run(debug=True)


# 1. Supplier Management Dashboard
# At the top, we should have four summary cards:
# Total Suppliers
# 24
# All registered suppliers

# Active Suppliers
# 19
# Currently supplying products

# Inactive Suppliers
# 5
# Not currently supplying

# Total Products Supplied
# 86
# Across all suppliers


# Illustrative figures for the proposed interface, not actual store data.
# 
# 2. Supplier List
# This will be the main section, with a searchable table.
# Supplier	Category	Phone	Products	Status
# FreshFarm Ltd.	Vegetables	98765XXXXX	12	Active
# DairyFresh Co.	Dairy	98765XXXXX	8	Active
# GrainWorld	Grains	98765XXXXX	15	Active
# DailyNeeds	FMCG	98765XXXXX	10	Inactive

# Each supplier should have:
# - View details
# - Edit supplier
# - Delete supplier (with confirmation)
# - Active/Inactive status



# 3. Add New Supplier
# A button called + Add Supplier should open a form containing:
# Field	Purpose
# Supplier Name	Business/person name
# Contact Person	Main representative
# Phone Number	Contact details
# Email	Business email
# Address	Supplier address
# Product Category	Dairy, Vegetables, Grains, etc.
# Status	Active or Inactive

# 4. Supplier Details Page / View
# When we click a supplier, we should see:
# - Supplier contact information
# - Products supplied
# - Total products supplied
# - Purchase history (later, when backend is connected)
# - Total purchase value (later)
# 5. Important future functionality
# Eventually, we should connect Suppliers with Products and Inventory.

# For example:
# Supplier: FreshFarm Ltd.
# Provides vegetables
# Products

# Tomatoes · Potatoes · Onions

# Inventory
# Stock quantities get updated when purchases are recorded

# This will make the project much more realistic.