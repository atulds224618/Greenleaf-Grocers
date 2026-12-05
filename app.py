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


if __name__ == '__main__':
    app.run(debug=True)


# 2. What should the Reports page contain?
# The Reports page should provide deeper analysis rather than repeating the same dashboard cards.










# 1. Revenue Analysis
# - Daily, weekly and monthly revenue
# - Custom date range
# - Previous-period comparison
# - Highest and lowest revenue days













# 2. Product Performance
# - Top 10 selling products
# - Least-selling products
# - Units sold
# - Revenue generated per product













# 3. Category Analysis
# - Revenue by category
# - Units sold by category
# - Category contribution percentage
# - Best and weakest categories













# 4. Payment Analysis
# - Cash, UPI and card transactions
# - Payment-wise revenue
# - Payment method contribution













# 5. Detailed Sales Report
# - All completed transactions
# - Invoice ID and date
# - Customer and payment details
# - Search and date filters