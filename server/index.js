const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { requireAuth, requireManager } = require('./middleware/auth');

const express = require('express');
const pool = require('./db');
const Model = require('./Model');
const { askGemini } = require('./ai');
const { sendSMS } = require('./twilio');
const { sendOrderEmail } = require('./email');

const session = require('express-session');
const passport = require('passport');
const { getDailyWeather } = require('./middleware/weather');
const GitHubStrategy = require('passport-github2').Strategy;
const PgSession = require('connect-pg-simple')(session);

const app = express();
const port = process.env.PORT || 3000;

// Session configuration
if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET is missing from server/.env');
}

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

app.use(session({
    store: new PgSession({
        pool: pool,
        tableName: 'user_sessions',
        createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 8
    }
}));

app.use(passport.initialize());
app.use(passport.session());

// Configure GitHub OAuth
passport.use(
    new GitHubStrategy(
        {
            clientID: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET,
            callbackURL: process.env.GITHUB_CALLBACK_URL
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                // Match GitHub's verified account ID to an existing employee
                const employee = await Model.getEmployeeByGithubId(profile.id);

                if (!employee) {
                    return done(null, false);
                }

                return done(null, employee);
            } catch (err) {
                return done(err);
            }
        }
    )
);

// Store employee ID in the session
passport.serializeUser((employee, done) => {
    done(null, employee.employee_id);
});

// Reload employee information from the database
passport.deserializeUser(async (employeeId, done) => {
    try {
        const employee = await Model.getEmployeeById(employeeId);
        done(null, employee || false);
    } catch (err) {
        done(err);
    }
});

app.use(express.json());

 
// Send email / SMS when an order is ready (Audrey's text notifications + Email)
app.post('/api/orders/:orderId/ready-notification', async (req, res) => {
    try {
        const { orderId } = req.params;

        // Retrieve the order and customer notification information
        const result = await pool.query(
            `SELECT order_id, customer_name, customer_email, email_consent, customer_phone, sms_consent
             FROM order_history
             WHERE order_id = $1`,
            [orderId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Order not found.'
            });
        }

        const order = result.rows[0];
        let smsSent = false;
        let emailSent = false;
        let smsSid = null;

        const tasks = [];

        // 1. Audrey's Twilio SMS Notification
        if (order.customer_phone && order.sms_consent === true) {
            tasks.push(
                sendSMS(order.customer_phone, 'sms_order_confirmation')
                    .then((message) => {
                        if (message?.sid && message.status !== 'failed' && message.status !== 'skipped') {
                            smsSid = message.sid;
                            smsSent = true;
                            console.log(`Ready SMS notification sent for order ${order.order_id}. SID: ${smsSid}`);
                        }
                    })
                    .catch((smsErr) => {
                        console.error('Failed to send ready SMS notification:', smsErr.message);
                    })
            );
        }

        // 2. Branded HTML Email Notification
        if (order.customer_email && order.email_consent !== false) {
            const readyMessage = `Troupe 04 Boba: Order #${order.order_id} is READY for pickup at the front counter! Enjoy! 🎉`;
            tasks.push(
                sendOrderEmail({
                    to: order.customer_email,
                    customerName: order.customer_name,
                    orderId: order.order_id,
                    status: 'Ready',
                    message: readyMessage
                })
                    .then((res) => {
                        if (res?.success) emailSent = true;
                    })
                    .catch((emailErr) => {
                        console.error('Failed to send ready email notification:', emailErr.message);
                    })
            );
        }

        // Run both concurrently so SMS delay never blocks email delivery
        await Promise.allSettled(tasks);

        return res.status(200).json({
            success: true,
            message: 'Ready notification processed successfully.',
            smsSent,
            emailSent,
            sid: smsSid
        });

    } catch (error) {
        console.error('Failed to send ready notification:', error);
        return res.status(500).json({
            error: 'Failed to send ready notification.'
        });
    }
});

// Demo login for TA testing
app.post('/api/auth/demo', async (req, res, next) => {
    // Only allow demo login when explicitly enabled
    if (process.env.ENABLE_DEMO_LOGIN !== 'true') {
        return res.status(404).json({ error: 'Not found' });
    }

    const { mode } = req.body;

    if (!['manager', 'cashier', 'kitchen'].includes(mode)) {
        return res.status(400).json({ error: 'Invalid login mode' });
    }

    try {
        // Retrieve your employee profile
        const employee = await Model.getEmployeeById(1);

        if (!employee) {
            return res.status(404).json({
                error: 'Demo employee not found'
            });
        }

        // Enforce manager permissions
        if (mode === 'manager' && !employee.is_manager) {
            return res.status(403).json({
                error: 'Manager access required'
            });
        }

        // Establish a real Passport session
        req.login(employee, (err) => {
            if (err) return next(err);

            res.json({
                success: true,
                redirectTo: `/${mode}`
            });
        });

    } catch (err) {
        console.error('Demo login error:', err);
        res.status(500).json({ error: 'Demo login failed' });
    }
});


// Start GitHub login
app.get('/api/auth/github', (req, res, next) => {
    const mode = req.query.mode;

    if (!['manager', 'cashier', 'kitchen'].includes(mode)) {
        return res.status(400).json({ error: 'Invalid login mode' });
    }

    req.session.loginMode = mode;

    req.session.save((err) => {
        if (err) {
            return next(err);
        }

        passport.authenticate('github', {
            scope: ['read:user']
        })(req, res, next);
    });
});

// GitHub OAuth callback
app.get(
    '/api/auth/github/callback',
    passport.authenticate('github', {
        failureRedirect: '/?login=denied',
        keepSessionInfo: true
    }),
    (req, res) => {
      
        const mode = req.session.loginMode;
        delete req.session.loginMode;

        // Manager dashboard requires manager permissions
        if (mode === 'manager' && !req.user.is_manager) {
            return req.logout(() => {
                res.redirect('/?login=forbidden');
            });
        }

        // Redirect to the selected dashboard
        const frontendUrl = process.env.FRONTEND_URL || '';

        if (mode === 'manager') {
            return res.redirect(`${frontendUrl}/manager`);
        }
        if (mode === 'cashier') {
          return res.redirect(`${frontendUrl}/cashier`);
        }

        return res.redirect(`${frontendUrl}/kitchen`);
    }
);

// Check current login status
app.get('/api/auth/me', (req, res) => {
    if (!req.isAuthenticated()) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    res.json({
        employeeId: req.user.employee_id,
        employeeName: req.user.employee_name,
        isManager: req.user.is_manager
    });
});

// Logout

app.post('/api/auth/logout', (req, res, next) => {
    const destroySession = () => {
        if (!req.session) {
            res.clearCookie('connect.sid');
            return res.json({ success: true });
        }

        req.session.destroy((err) => {
            if (err) return next(err);

            res.clearCookie('connect.sid');
            return res.json({ success: true });
        });
    };

    if (req.isAuthenticated()) {
        req.logout((err) => {
            if (err) return next(err);
            destroySession();
        });
    } else {
        destroySession();
    }
});


app.get('/api/orders_products', requireManager, async (req, res) => {
  try {
    const { order_id } = req.query;
    const data = await Model.getOrderProducts(order_id);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to load product names'
    });
  }
});

app.get('/api/orders_addins', async (req, res) => {
  try {
    const { order_id } = req.query;
    const data = await Model.getOrderAddIns(order_id);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to load order add-ins'
    });
  }
});

// GET order_history between two dates (or most recent if dates omitted)
app.get('/api/order_history', requireManager, async (req, res) => {
  try {
    const { startDate, endDate, limit } = req.query;
    const data = await Model.getOrderHistory(startDate, endDate, limit);
    res.json(data);
  } catch (err) {
    console.error('Failed to load order_history:', err);
    res.status(500).json({
      error: 'Failed to load order_history'
    });
  }
});

// GET ManagerView data
app.get('/api/manager', requireManager, async (req, res) => {
  try {
    const data = await Model.getManagerData();
    res.json(data);
  } catch (err) {
    console.error('Database connection error:', err);
    res.status(500).json({
      error: 'Failed to load manager data'
    });
  }
});

// GET menu
app.get('/api/menu', async (req, res) => {
  try {
    const data = await Model.getMenuItems();
    res.json(data);
  } catch (err) {
    console.error('Database connection error:', err);
    res.status(500).json({
      error: 'Failed to load menu items'
    });
  }
});


// GET addable items
app.get('/api/addable-items', async (req, res) => {
  try {
    const data = await Model.getAddableItems();
    res.json(data);
  } catch (err) {
    console.error('Database connection error:', err);
    res.status(500).json({
      error: 'Failed to load addable items'
    });
  }
});


// GET low stock items
app.get('/api/inventory/low-stock', requireManager, async (req, res) => {
  try {
    const data = await Model.getLowStockItems();
    res.json(data);
  } catch (err) {
    console.error('Database connection error:', err);
    res.status(500).json({
      error: 'Failed to load low stock items'
    });
  }
});


// GET sales report
app.get('/api/salesReport', requireManager, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const data = await Model.getSalesReport(startDate, endDate);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to load sales report'
    });
  }
});

// GET full inventory
app.get('/api/inventory', requireManager, async (req, res) => {
    try {
        const data = await Model.getInventory();
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load inventory' });
    }
});

// Update inventory stock
app.put('/api/inventory/:itemName', requireManager, async (req, res) => {
    try {
        const { itemName } = req.params;
        const { amount } = req.body;
        await Model.updateInventoryStock(itemName, amount);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update inventory stock' });
    }
});

// GET inventory usage chart
app.get('/api/reports/inventory-usage', requireManager, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const data = await Model.getInventoryUsage(startDate, endDate);
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load inventory usage report' });
    }
});

// GET X-Report
app.get('/api/reports/x-report', requireManager, async (req, res) => {
    try {
        const { date } = req.query;
        const data = await Model.getXReport(date);
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load X-Report' });
    }
});

// GET employees
app.get('/api/employees', requireManager, async (req, res) => {
    try {
        const data = await Model.getEmployees();
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load employees' });
    }
});

// Update employee
app.put('/api/employees/:employeeId', requireManager, async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { employeeName, isManager, password } = req.body;
        await Model.updateEmployee(employeeId, employeeName, isManager, password);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update employee' });
    }
});

// GET all items TODO- should this be auth protected?
app.get('/api/items', requireManager, async (req, res) => {
    try {
        const data = await Model.getItems();
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load items' });
    }
});

// GET product constituent items
app.get('/api/products/:name/constituents', requireManager, async (req, res) => {
    try {
        const { name } = req.params;
        const data = await Model.getConstituentItemsForProduct(name);
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load product constituent items' });
    }
});

// Update product price
app.put('/api/products/:productName', requireManager, async (req, res) => {
    try {
        const { productName } = req.params;
        const { price } = req.body;
        await Model.updateProductPrice(productName, price);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update product price' });
    }
});


//add inventory item
app.post('/api/inventory', requireManager, async (req, res) => {
  try {
    const { itemName, initialStock, supplierCost, isAddable } = req.body;

    const success = await Model.addInventoryItem(
      itemName,
      initialStock,
      supplierCost,
      isAddable
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid item name' });
    }

    res.status(201).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add inventory item' });
  }
});

//add employee
app.post('/api/employees', requireManager, async (req, res) => {
  try {
    const { employeeName, manager, password, userid } = req.body;

    const success = await Model.addEmployee(
      employeeName, manager, password, userid
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid employee name' });
    }

    res.status(201).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add employee' });
  }
});

//remove employee
app.delete('/api/employees/:employeeId', requireManager, async (req, res) => {
  try {
    const { employeeId } = req.params;

    const success = await Model.removeEmployee(
      employeeId
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }

    res.status(200).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove employee' });
  }
});

//add product
app.post('/api/products', requireManager, async (req, res) => {
  try {
    const { productName, price } = req.body;

    const success = await Model.addProduct(
      productName, price
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid product name' });
    }

    res.status(201).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add product' });
  }
});

//remove product
app.delete('/api/products/:productName', requireManager, async (req, res) => {
  try {
    const { productName } = req.params;

    const success = await Model.removeProduct(
      productName
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid product name' });
    }

    res.status(200).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove product' });
  }
});

//add item
app.post('/api/items', requireManager, async (req, res) => {
  try {
    const { itemName, supplierPricePerUnit, isAddable } = req.body;

    const success = await Model.addItem(
      itemName, supplierPricePerUnit, isAddable
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid item name' });
    }

    res.status(201).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add item' });
  }
});

//remove item
app.delete('/api/items/:itemName', requireManager, async (req, res) => {
  try {
    const { itemName } = req.params;

    const success = await Model.removeItem(
      itemName
    );

    if (!success) {
      return res.status(400).json({ error: 'Invalid item name' });
    }

    res.status(200).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// add product with constituent items
app.post('/api/products/complete', requireManager, async (req, res) => {
  try {
    const {
      productName,
      price,
      constituentItems,
      newItemsStock
    } = req.body;

    const success = await Model.addProductWithItems(
      productName,
      price,
      constituentItems,
      newItemsStock
    );

    if (!success) {
      return res.status(400).json({
        error: 'Failed to add product with items'
      });
    }

    res.status(201).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to add product with items'
    });
  }
});


// Update product constituents
app.put('/api/products/:name/constituents', requireManager, async (req, res) => {
  try {
    const { name } = req.params;
    const { constituentItems } = req.body;

    if (!Array.isArray(constituentItems)) {
      return res.status(400).json({
        error: 'Constituent items must be an array'
      });
    }

    const success = await Model.setProductConstituentItems(
      name,
      constituentItems
    );

    if (!success) {
      return res.status(400).json({
        error: 'Failed to update product constituents'
      });
    }

    res.status(200).json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to update product constituents'
    });
  }
});

// Place order
app.post('/api/orders', async (req, res) => {
  try {
    const result = await Model.placeOrder(req.body);

    if (!result) {
      return res.status(400).json({
        error: 'Failed to place order'
      });
    }

    const orderId = typeof result === 'object' ? result.orderId : result;

    // Send confirmation email & digital receipt (awaited so Render does not throttle before delivery)
    if (req.body.customerEmail && req.body.emailConsent !== false) {
      try {
        await sendOrderEmail({
          to: req.body.customerEmail,
          customerName: req.body.customerName || 'Boba Lover',
          orderId,
          status: 'In Queue',
          message: 'Your order has been placed and confirmed! Est. pickup in ~15 mins at our front counter. We\'ll update you as your drink is prepared.',
          items: req.body.items,
          totalPrice: req.body.totalPrice
        });
      } catch (emailErr) {
        console.warn('Initial email dispatch notice:', emailErr.message);
      }
    }

    res.status(201).json({ success: true, orderId });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to place order'
    });
  }
});

// Get weather information for the day for the kiosk
app.get('/api/weather', async (req, res) => {
  const weather = await getDailyWeather();
  if (!weather) return res.status(503).json({ error: 'Weather unavailable' });
  res.json(weather);
});

// GET customer order history
app.get('/api/customer/orders', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name || !name.trim()) {
      return res.json([]);
    }
    const result = await pool.query(
      `SELECT order_id, total_price, customer_name, date_time 
       FROM order_history 
       WHERE LOWER(customer_name) = LOWER($1) 
       ORDER BY date_time DESC 
       LIMIT 15`,
      [name.trim()]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Failed to get customer orders:', err);
    res.status(500).json({ error: 'Failed to fetch customer orders' });
  }
});

// Look up an existing customer by email or phone number
app.post('/api/customer/lookup', async (req, res) => {
    try {
        const { email, phone, query } = req.body;
        const candidate = email || query || phone;

        if (!candidate || typeof candidate !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'An email address or phone number is required.'
            });
        }

        const trimmed = candidate.trim();

        // 1. Email lookup
        if (trimmed.includes('@')) {
            const customer = await Model.getCustomerByEmail(trimmed);
            return res.json({
                success: true,
                customer
            });
        }

        // 2. Phone lookup (E.164 format)
        if (!/^\+[1-9]\d{7,14}$/.test(trimmed)) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid email or phone number.'
            });
        }

        const customer = await Model.getCustomerByPhone(trimmed);

        return res.json({
            success: true,
            customer
        });

    } catch (err) {
        console.error('Customer lookup error:', err);
        return res.status(500).json({
            success: false,
            error: 'Unable to look up customer.'
        });
    }
});


// Create a customer account or return the existing account (email or phone)
app.post('/api/customer', async (req, res) => {
    try {
        const { customerName, phone, email } = req.body;

        if (!customerName || typeof customerName !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Customer name is required.'
            });
        }

        const normalizedName = customerName.trim();
        if (!normalizedName || normalizedName.length > 100) {
            return res.status(400).json({
                success: false,
                error: 'Customer name must be between 1 and 100 characters.'
            });
        }

        if (!email && !phone) {
            return res.status(400).json({
                success: false,
                error: 'An email address or phone number is required.'
            });
        }

        const cleanEmail = email && typeof email === 'string' ? email.trim() : null;
        const cleanPhone = phone && typeof phone === 'string' ? phone.trim() : null;

        const customer = await Model.createOrFindCustomer(
            normalizedName,
            { email: cleanEmail, phone: cleanPhone }
        );

        return res.status(200).json({
            success: true,
            customer
        });

    } catch (err) {
        console.error('Customer creation error:', err);
        return res.status(500).json({
            success: false,
            error: 'Unable to create customer account.'
        });
    }
});


// AI Personal Assistant
app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body;

        // Validate customer message
        if (!message || typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                error: 'A message is required.'
            });
        }

        if (message.length > 1000) {
            return res.status(400).json({
                error: 'Message is too long.'
            });
        }

        // Retrieve current menu information from database
        const [menu, addableItems] = await Promise.all([
            Model.getMenuItems(),
            Model.getAddableItems()
        ]);

        // Ask Gemini to generate a response
        const reply = await askGemini(
            message.trim(),
            menu,
            addableItems
        );

        res.json({ reply });

    } catch (error) {
        console.error('AI Assistant Error:', error);

        res.status(500).json({
            error: 'Unable to generate an AI response.'
        });
    }
});

// GET order status and text notification thread (PB-15)
app.get('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const result = await Model.getOrderStatus(orderId);
    if (!result) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(result);
  } catch (err) {
    console.error('Failed to fetch order status:', err);
    res.status(500).json({ error: 'Failed to fetch order status' });
  }
});

// PUT update order status and trigger SMS notifications (PB-15)
app.put('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }
    const updated = await Model.updateOrderStatus(orderId, status);
    if (!updated) {
      return res.status(404).json({ error: 'Order not found' });
    }
    // Dispatch live status notifications in parallel
    const statusTasks = [];

    if (updated.customer_email && updated.email_consent !== false) {
      statusTasks.push(
        sendOrderEmail({
          to: updated.customer_email,
          customerName: updated.customer_name || 'Boba Lover',
          orderId,
          status,
          message: updated.notification?.message || `Order #${orderId} status updated to ${status}.`
        }).catch((emailErr) => {
          console.warn('Status email dispatch notice:', emailErr.message);
        })
      );
    }

    // Dispatch SMS when order is Ready (Audrey's approved Twilio template)
    if (updated.customer_phone && updated.sms_consent === true && status === 'Ready') {
      statusTasks.push(
        sendSMS(
          updated.customer_phone,
          'sms_order_confirmation'
        ).catch((smsErr) => {
          console.warn('Status SMS dispatch notice:', smsErr.message);
        })
      );
    }

    await Promise.allSettled(statusTasks);

    res.json({ success: true, ...updated });
  } catch (err) {
    console.error('Failed to update order status:', err);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// POST submit post-order recommendation rating and feedback (PB-16)
app.post('/api/recommendations/rate', async (req, res) => {
  try {
    const { quizTraits, productName, rating, feedbackTag } = req.body;
    if (!productName || !rating) {
      return res.status(400).json({ error: 'productName and rating are required' });
    }
    const feedback = await Model.saveRecommendationFeedback({
      quizTraits,
      productName,
      rating: parseInt(rating, 10),
      feedbackTag
    });
    res.status(201).json({ success: true, feedback });
  } catch (err) {
    console.error('Failed to save recommendation feedback:', err);
    res.status(500).json({ error: 'Failed to save recommendation feedback' });
  }
});

// GET recommendation analytics and adaptive rating stats (PB-16)
app.get('/api/recommendations/stats', async (req, res) => {
  try {
    const stats = await Model.getRecommendationFeedbackStats();
    res.json(stats);
  } catch (err) {
    console.error('Failed to fetch recommendation stats:', err);
    res.status(500).json({ error: 'Failed to fetch recommendation stats' });
  }
});

// Diagnostic endpoint for testing live email delivery
app.get('/api/test-email', async (req, res) => {
  const to = req.query.to || 'joshua.christopher.holmes@gmail.com';
  try {
    const start = Date.now();
    const result = await sendOrderEmail({
      to,
      customerName: 'Joshua (Live Verification)',
      orderId: 88888,
      status: 'Ready',
      message: 'Instant test notification from the Troupe 04 Boba live server!',
      items: [{ productName: 'Classic Black Milk Tea', itemTotal: 6.50 }],
      totalPrice: 6.50
    });
    const durationMs = Date.now() - start;
    res.json({ success: true, to, durationMs, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve static frontend assets built by Vite
const distPath = path.join(__dirname, '../dist');
const indexHtmlPath = path.join(distPath, 'index.html');
app.use(express.static(distPath));

// Fallback all non-API GET routes to index.html for React Router SPA
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    if (fs.existsSync(indexHtmlPath)) {
      return res.sendFile(indexHtmlPath);
    } else {
      return res.status(200).send('API server running. Build the frontend with `npm run build` to view the UI.');
    }
  }
  next();
});

const server = app.listen(port, () => {
  console.log(`Express server running on port ${port}`);
  console.log(
    `Configured database: ${process.env.PSQL_DATABASE}@${process.env.PSQL_HOST}`
  );
  console.log(
    `Frontend build status: ${fs.existsSync(indexHtmlPath) ? 'FOUND dist/index.html' : 'MISSING dist/index.html'} at ${indexHtmlPath}`
  );
});

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  server.close(async () => {
    try {
      await pool.end();
      console.log('Database pool closed. Server shutdown.');
      process.exit(0);
    } catch (err) {
      console.error('Error closing database pool:', err);
      process.exit(1);
    }
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
