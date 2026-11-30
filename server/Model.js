const pool = require('./db');

//GETTERS

async function getInventory() {
  const result = await pool.query(
    `SELECT item_name, amount
         FROM inventory
         ORDER BY item_name ASC`
  );

  return result.rows;
}

// Grabs all active products from the Products table, along with their constituent items from Products_Items
async function getMenuItems() {
  try {
    //get menu items
    const productResult = await pool.query(
      'SELECT Product_Name, Price FROM Products ORDER BY Product_Name ASC'
    );

    const products = productResult.rows.map(rows => ({
      name: rows.product_name,
      price: Number(rows.price),
      constituentItems: []
    }));

    //map each product to corresponding object
    const productMap = new Map(
      products.map(product => [product.name, product])
    );

    //get constituent items
    const ingredientResult = await pool.query(
      'SELECT Product_Name, Item_Name FROM Products_Items ORDER BY Product_Name, Item_Name'
    )

    //link them
    for (const row of ingredientResult.rows) {
      const product = productMap.get(row.product_name);
      if (product && row.item_name != null) {
        product.constituentItems.push(row.item_name);
      }
    }

    return products;

  } catch (err) {
    console.error('Error fetching nemu items: ', err);
    throw err;
  }
}

async function getOrderProducts(order_id) {
  try {
    const result = await pool.query(
      `SELECT product_name FROM orders_products WHERE order_id = $1`,
      [order_id]
    );
    return result.rows;
  } catch (err) {
    console.error('Error getting products associated with order_id: ', err);
    throw err;
  }
}

async function getOrderAddIns(order_id) {
  try {
    const result = await pool.query(
      `SELECT item_name FROM add_ins WHERE order_id = $1 ORDER BY item_name ASC`,
      [order_id]
    );
    return result.rows.map(r => r.item_name);
  } catch (err) {
    console.error('Error getting add-ins associated with order_id: ', err);
    return [];
  }
}
/*
async function getOrderHistory(startDate, endDate, limit) {
  try {
    const result = await pool.query(
      `SELECT *
       FROM order_history
       WHERE date_time >= $1::timestamp
       AND date_time <= $2::timestamp
       LIMIT $3`,
      [
        `${startDate} 08:00:00`,
        `${endDate} 23:59:59`,
        Number(limit)
      ]
    );

    return result.rows;
  } catch (err) {
    console.error('Error getting order history:', err);
    throw err;
  }
}
*/
// Grabs all items marked is_addable = true from the Items table that are currently in stock (amount > 0)
async function getAddableItems() {
  try {
    const result = await pool.query(
      `SELECT i.item_name FROM items i
            LEFT JOIN inventory inv ON LOWER(i.item_name) = LOWER(inv.item_name)
            WHERE i.is_addable = true AND COALESCE(inv.amount, 0) > 0
            ORDER BY i.item_name ASC`
    );

    return result.rows.map(row => row.item_name);

  } catch (err) {
    console.error('Error getting addable items: ', err);
    throw err;
  }
}

// Grabs all inventory item names from the Items table
async function getAllItemNames() {
  try {
    const result = await pool.query(
      `SELECT item_name FROM items ORDER BY item_name ASC`
    );

    return result.rows.map(row => row.item_name);

  } catch (err) {
    console.error('Error fetching all item names: ', err);
    throw err;
  }
}

async function getConstituentItemsForProduct(productName) {
  try {
    const result = await pool.query(
      `SELECT item_name FROM products_items WHERE LOWER(product_name) = LOWER($1) ORDER BY item_name ASC`,
      [productName]
    );

    return result.rows.map(row => row.item_name);

  } catch (err) {
    console.error('Error fetching constituent items: ', err);
    throw err;
  }
}

async function getLowStockItems() {
  try {
    const result = await pool.query(
      `SELECT * FROM inventory WHERE amount < 50`
    );

    return result.rows;

  } catch (err) {
    console.error('Error fetching low stock items: ', err);
    throw err;
  }
}

//get daily info for sales report
async function getSalesReport(startDate, endDate) {
  try {
    const result = await pool.query(
      `SELECT
                op.product_name AS product_name,
                COUNT(op.product_name) AS units_sold,
                ROUND(SUM(p.price), 2) AS total_sales
             FROM order_history oh
             JOIN orders_products op ON oh.order_id = op.order_id
             JOIN products p ON op.product_name = p.product_name
             WHERE oh.date_time >= $1::date
               AND oh.date_time < ($2::date + INTERVAL '1 day')
             GROUP BY op.product_name
             ORDER BY units_sold DESC`,
      [startDate, endDate]
    );

    return result.rows;
  } catch (err) {
    console.error('Error fetching sales report:', err);
    throw err;
  }
}

//SETTERS

//note: manager is BOOL
async function addEmployee(employeeName, manager, password, userid) {
  try {
    const isMgr =
      manager === true ||
      manager === 'true' ||
      manager === 't' ||
      manager === 1;

    await pool.query(
      `INSERT INTO employees (
        employee_name,
        is_manager,
        password,
        github_id
      )
      VALUES ($1, $2, $3, $4)`,
      [employeeName, isMgr, password, userid]
    );

    return true;
  } catch (err) {
    console.error('Error adding employee:', err);
    throw err;
  }
}

async function removeEmployee(employeeID) {
  try {
    const result = await pool.query(
      `UPDATE employees
       SET is_active = FALSE
       WHERE employee_id = $1
       AND is_active = TRUE`,
      [employeeID]
    );

    return result.rowCount > 0;
  } catch (err) {
    console.error('Error removing employee:', err);
    throw err;
  }
}

async function addProduct(productName, price) {
  try {
    await pool.query(
      `INSERT INTO products (product_name, price)
            VALUES ($1, $2)`,
      [productName, price]
    );
    return true;
  } catch (err) {
    console.error('Error adding product: ', err);
    throw err;
  }
}

async function removeProduct(productName) {
  try {
    await pool.query(
      `DELETE FROM products_items
            WHERE product_name = $1`,
      [productName]
    );

    const result = await pool.query(
      `DELETE FROM products
            WHERE product_name = $1`,
      [productName]
    );
    return result.rowCount > 0;
  } catch (err) {
    console.error('Error removing product: ', err);
    throw err;
  }
}

async function addItem(itemName, supplierPricePerUnit, isAddable) {
  try {
    await pool.query(
      `INSERT INTO items (item_name, price, is_addable)
            VALUES ($1, $2, $3)`,
      [itemName, supplierPricePerUnit, isAddable]
    );
    return true;
  } catch (err) {
    console.error('Error adding item: ', err);
    throw err;
  }
}

async function removeItem(itemName) {
  try {
    await pool.query(
      `DELETE FROM products_items
            WHERE item_name = $1`,
      [itemName]
    );

    await pool.query(
      `DELETE FROM inventory
            WHERE item_name = $1`,
      [itemName]
    );

    const result = await pool.query(
      `DELETE FROM items
            WHERE item_name = $1`,
      [itemName]
    );
    return result.rowCount > 0;
  } catch (err) {
    console.error('Error removing item: ', err);
    throw err;
  }
}

//adds inevntory item: requires one db transaction to ensure that they succeed or fail together
async function addInventoryItem(itemName, initialStock, supplierCost, isAddable) {
  if (!itemName || !itemName.trim()) {
    return false;
  }

  const name = itemName.trim();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO items (item_name, price, is_addable)
        VALUES ($1, $2, $3)
        ON CONFLICT (item_name)
        DO UPDATE SET
            price = EXCLUDED.price,
            is_addable = EXCLUDED.is_addable`,
      [name, supplierCost, isAddable]
    );

    await client.query(
      `INSERT INTO inventory (item_name, amount)
        VALUES ($1, $2)
        ON CONFLICT (item_name)
        DO UPDATE SET amount = EXCLUDED.amount`,
      [name, initialStock]
    );

    await client.query('COMMIT');
    return true;

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error adding inventory item:', error);
    throw error;

  } finally {
    client.release();
  }
}

// Adds a product and links its constituent items
async function addProductWithItems(
  productName,
  price,
  constituentItems,
  newItemsStock = null
) {
  if (!productName || !productName.trim()) {
    return false;
  }

  if (!Number.isFinite(Number(price)) || Number(price) < 0) {
    return false;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const trimmedName = productName.trim();

    // 1. Insert or update product
    await client.query(
      `INSERT INTO products (product_name, price)
             VALUES ($1, $2)
             ON CONFLICT (product_name)
             DO UPDATE SET price = EXCLUDED.price`,
      [trimmedName, price]
    );

    // 2. Process constituent items
    if (Array.isArray(constituentItems)) {
      for (const itemName of constituentItems) {
        if (!itemName || !itemName.trim()) continue;

        const trimmedItem = itemName.trim();

        // Check if item already exists
        const checkResult = await client.query(
          `SELECT COUNT(*)
                     FROM items
                     WHERE LOWER(item_name) = LOWER($1)`,
          [trimmedItem]
        );

        const exists = Number(checkResult.rows[0].count) > 0;

        // 3. Create missing item and inventory record
        if (!exists) {
          const stockAmt =
            newItemsStock?.[trimmedItem] ?? 100;

          await client.query(
            `INSERT INTO items
                            (item_name, price, is_addable)
                         VALUES ($1, 0.25, false)
                         ON CONFLICT DO NOTHING`,
            [trimmedItem]
          );

          await client.query(
            `INSERT INTO inventory (item_name, amount)
                         VALUES ($1, $2)
                         ON CONFLICT (item_name)
                         DO UPDATE SET amount = EXCLUDED.amount`,
            [trimmedItem, stockAmt]
          );
        }

        // 4. Link item to product
        await client.query(
          `INSERT INTO products_items
                        (item_name, product_name)
                     VALUES ($1, $2)
                     ON CONFLICT DO NOTHING`,
          [trimmedItem, trimmedName]
        );
      }
    }

    await client.query('COMMIT');
    return true;

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding product with items:', err);
    return false;

  } finally {
    client.release();
  }
}

// Replaces constituent items for an existing product
async function setProductConstituentItems(productName, constituentItems) {
  if (!productName || !productName.trim()) {
    return false;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const trimmedName = productName.trim();

    // Remove existing constituent items
    await client.query(
      `DELETE FROM products_items
             WHERE LOWER(product_name) = LOWER($1)`,
      [trimmedName]
    );

    // Insert new constituent items
    if (Array.isArray(constituentItems)) {
      for (const item of constituentItems) {
        if (!item || !item.trim()) continue;

        await client.query(
          `INSERT INTO products_items
                        (item_name, product_name)
                     VALUES ($1, $2)
                     ON CONFLICT DO NOTHING`,
          [item.trim(), trimmedName]
        );
      }
    }

    await client.query('COMMIT');
    return true;

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error updating constituent items:', err);
    return false;

  } finally {
    client.release();
  }
}

// Saves order details, records add-ins, and updates inventory
async function placeOrder(order) {
  if (!order || !Array.isArray(order.items) || order.items.length === 0) {
    console.error('Cannot process checkout with null or empty cart!');
    return false;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');


    // Default invalid/guest employee IDs to 0
    const employeeId = order.employeeId < 0 ? 0 : order.employeeId;
    const customerName = order.customerName || 'Guest';

    // Optional customer information
    const customerId =
      order.customerId == null || order.customerId === ''
        ? null
        : Number(order.customerId);

    if (customerId !== null && (!Number.isInteger(customerId) || customerId <= 0)) {
      throw new Error('Invalid customer ID.');
    }

    const customerPhone = order.customerPhone ? String(order.customerPhone).trim() : null;
    const customerEmail = order.customerEmail ? String(order.customerEmail).trim() : null;
    const smsConsent = order.smsConsent === true && !!customerPhone;
    const emailConsent = order.emailConsent !== false && !!customerEmail;
    const orderStatus = order.orderStatus || 'In Queue';

    // A. Insert order history record
    const orderResult = await client.query(
      `INSERT INTO order_history
          (employee_id, total_price, customer_name, customer_id, customer_phone, customer_email, sms_consent, email_consent, order_status, date_time)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
      RETURNING order_id`,
      [
        employeeId,
        order.totalPrice,
        customerName,
        customerId,
        customerPhone,
        customerEmail,
        smsConsent,
        emailConsent,
        orderStatus
      ]
    );


    const orderId = orderResult.rows[0].order_id;

    // Sync customer name to customers table if customer account is linked
    if (customerId !== null && customerName && customerName !== 'Guest') {
      await client.query(
        'UPDATE customers SET customer_name = $1 WHERE customer_id = $2',
        [customerName, customerId]
      );
    }

    // Insert initial notification if email or phone provided and consented
    if ((customerEmail && emailConsent) || (customerPhone && smsConsent)) {
      const initialMsg = `Troupe 04 Boba: Order #${orderId} confirmed! Est. pickup in ~15 mins. Fresh drinks brewing soon!`;
      await client.query(
        `INSERT INTO order_notifications (order_id, phone_number, customer_email, message, status, sent_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)`,
        [orderId, customerPhone, customerEmail, initialMsg, orderStatus]
      );
    }

    // B. Insert products, add-ins, and deduct inventory
    for (const product of order.items) {

      // Link product to order
      await client.query(
        `INSERT INTO orders_products (order_id, product_name)
                 VALUES ($1, $2)`,
        [orderId, product.productName]
      );

      // Record additions in add_ins
      if (Array.isArray(product.selectAddOns)) {
        for (const custom of product.selectAddOns) {
          if (custom.isAddition) {
            await client.query(
              `INSERT INTO add_ins (order_id, item_name)
                             SELECT $1, $2
                             WHERE EXISTS (
                                 SELECT 1 FROM items
                                 WHERE LOWER(item_name) = LOWER($2)
                             )`,
              [orderId, custom.itemName]
            );
          }
        }
      }

      // Deduct inventory for each final constituent item
      if (Array.isArray(product.finalConstituentItems)) {
        for (const ingredient of product.finalConstituentItems) {
          if (!ingredient || !ingredient.trim()) continue;

          await client.query(
            `UPDATE inventory
                         SET amount = GREATEST(0, amount - 1)
                         WHERE LOWER(item_name) = LOWER($1)`,
            [ingredient.trim()]
          );
        }
      }
    }

    await client.query('COMMIT');

    console.log(`Order #${orderId} saved successfully!`);
    return { success: true, orderId };

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error saving order:', err);
    return false;

  } finally {
    client.release();
  }
}

// Update order status and record SMS notification if consented
async function updateOrderStatus(orderId, status) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query(
      `UPDATE order_history
       SET order_status = $1
       WHERE order_id = $2
       RETURNING order_id, customer_name, customer_phone, customer_email, sms_consent, email_consent, order_status`,
      [status, orderId]
    );

    if (res.rowCount === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const order = res.rows[0];
    let notification = null;

    if ((order.customer_email && order.email_consent) || (order.customer_phone && order.sms_consent)) {
      let message = '';
      const sLower = (status || '').toLowerCase();
      if (sLower === 'preparing' || sLower === 'in progress' || sLower === 'brewing') {
        message = `Troupe 04 Boba: Order #${orderId} is now being brewed fresh by our baristas! 🧋`;
      } else if (sLower === 'ready') {
        message = `Troupe 04 Boba: Order #${orderId} is READY for pickup at the front counter! Enjoy! 🎉`;
      } else if (sLower === 'completed' || sLower === 'picked up' || sLower === 'archived') {
        message = `Troupe 04 Boba: Order #${orderId} has been picked up. Thank you for visiting Troupe 04 Boba!`;
      } else if (sLower === 'in queue') {
        message = `Troupe 04 Boba: Order #${orderId} is confirmed and in our kitchen queue.`;
      } else {
        message = `Troupe 04 Boba: Order #${orderId} status updated to ${status}.`;
      }

      const notifRes = await client.query(
        `INSERT INTO order_notifications (order_id, phone_number, customer_email, message, status, sent_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
         RETURNING *`,
        [orderId, order.customer_phone, order.customer_email, message, status]
      );
      notification = notifRes.rows[0];
    }

    await client.query('COMMIT');
    return { ...order, notification };
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error updating order status:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Get order status and notification log
async function getOrderStatus(orderId) {
  try {
    const orderRes = await pool.query(
      `SELECT order_id, customer_name, customer_phone, customer_email, sms_consent, email_consent, order_status, date_time, total_price
       FROM order_history WHERE order_id = $1`,
      [orderId]
    );
    if (orderRes.rowCount === 0) return null;
    const notifsRes = await pool.query(
      `SELECT * FROM order_notifications WHERE order_id = $1 ORDER BY sent_at ASC`,
      [orderId]
    );
    return {
      order: orderRes.rows[0],
      notifications: notifsRes.rows
    };
  } catch (err) {
    console.error('Error fetching order status:', err);
    throw err;
  }
}

// Save post-order recommendation feedback for adaptive learning
async function saveRecommendationFeedback({ quizTraits, productName, rating, feedbackTag }) {
  try {
    const res = await pool.query(
      `INSERT INTO recommendation_feedback (quiz_traits, product_name, rating, feedback_tag, created_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING *`,
      [quizTraits ? JSON.stringify(quizTraits) : null, productName, rating, feedbackTag || null]
    );
    return res.rows[0];
  } catch (err) {
    console.error('Error saving recommendation feedback:', err);
    throw err;
  }
}

// Retrieve recommendation analytics and product rating boosts
async function getRecommendationFeedbackStats() {
  try {
    const summaryRes = await pool.query(
      `SELECT ROUND(AVG(rating)::numeric, 2) as overall_avg, COUNT(*) as total_feedback FROM recommendation_feedback`
    );
    const productsRes = await pool.query(
      `SELECT product_name, ROUND(AVG(rating)::numeric, 2) as avg_rating, COUNT(*) as review_count
       FROM recommendation_feedback
       GROUP BY product_name
       ORDER BY avg_rating DESC, review_count DESC`
    );
    const recentRes = await pool.query(
      `SELECT id, product_name, rating, feedback_tag, quiz_traits, created_at
       FROM recommendation_feedback
       ORDER BY created_at DESC
       LIMIT 15`
    );
    return {
      summary: summaryRes.rows[0],
      productRatings: productsRes.rows,
      recent: recentRes.rows
    };
  } catch (err) {
    console.error('Error fetching recommendation feedback stats:', err);
    throw err;
  }
}

async function getEmployees() {
  try {
    const result = await pool.query(
      `SELECT employee_id, employee_name, is_manager 
             FROM employees 
             WHERE is_active = TRUE
             ORDER BY employee_id ASC`
    );
    return result.rows;
  } catch (err) {
    console.error('Error fetching employees:', err);
    throw err;
  }
}

// Find an employee using their GitHub account ID
async function getEmployeeByGithubId(githubId) {
  try {
    const result = await pool.query(
      `SELECT employee_id, employee_name, is_manager, github_id
             FROM employees
             WHERE github_id = $1
             AND is_active = TRUE`,
      [githubId]
    );

    return result.rows[0] || null;
  } catch (err) {
    console.error('Error fetching employee by GitHub ID:', err);
    throw err;
  }
}

// Find an employee using their POS employee ID
async function getEmployeeById(employeeId) {
  try {
    const result = await pool.query(
      `SELECT employee_id, employee_name, is_manager, github_id
             FROM employees
             WHERE employee_id = $1`,
      [employeeId]
    );

    return result.rows[0] || null;
  } catch (err) {
    console.error('Error fetching employee by ID:', err);
    throw err;
  }
}

async function updateEmployee(employeeId, employeeName, isManager, password) {
  try {
    const isMgr = isManager === true || isManager === 'true' || isManager === 't' || isManager === 1;
    if (password && password.trim() !== '') {
      await pool.query(
        `UPDATE employees 
                 SET employee_name = $1, is_manager = $2, password = $3 
                 WHERE employee_id = $4`,
        [employeeName, isMgr, password, employeeId]
      );
    } else {
      await pool.query(
        `UPDATE employees 
                 SET employee_name = $1, is_manager = $2 
                 WHERE employee_id = $3`,
        [employeeName, isMgr, employeeId]
      );
    }
    return true;
  } catch (err) {
    console.error('Error updating employee:', err);
    throw err;
  }
}

async function updateProductPrice(productName, price) {
  try {
    await pool.query(
      `UPDATE products SET price = $1 WHERE product_name = $2`,
      [price, productName]
    );
    return true;
  } catch (err) {
    console.error('Error updating product price:', err);
    throw err;
  }
}

async function updateInventoryStock(itemName, amount) {
  try {
    await pool.query(
      `UPDATE inventory SET amount = $1 WHERE item_name = $2`,
      [amount, itemName]
    );
    return true;
  } catch (err) {
    console.error('Error updating inventory stock:', err);
    throw err;
  }
}

async function getItems() {
  try {
    const result = await pool.query(
      `SELECT i.item_name, i.price, i.is_addable, COALESCE(inv.amount, 0) AS amount
             FROM items i
             LEFT JOIN inventory inv ON i.item_name = inv.item_name
             ORDER BY i.item_name ASC`
    );
    return result.rows;
  } catch (err) {
    console.error('Error fetching items:', err);
    throw err;
  }
}

async function getXReport(targetDate) {
  try {
    let dateFilter = "DATE(date_time) = CURRENT_DATE";
    let params = [];
    if (targetDate && targetDate !== 'CURRENT_DATE' && targetDate !== 'today') {
      dateFilter = "DATE(date_time) = $1::date";
      params = [targetDate];
    }

    const incomeByHourRes = await pool.query(
      `SELECT EXTRACT(HOUR FROM date_time)::int AS hour, ROUND(SUM(total_price), 2) AS total_income
             FROM order_history
             WHERE ${dateFilter}
             GROUP BY EXTRACT(HOUR FROM date_time)
             ORDER BY hour ASC`,
      params
    );

    const transactionsByHourRes = await pool.query(
      `SELECT EXTRACT(HOUR FROM date_time)::int AS hour, COUNT(*)::int AS transactions
             FROM order_history
             WHERE ${dateFilter}
             GROUP BY EXTRACT(HOUR FROM date_time)
             ORDER BY hour ASC`,
      params
    );

    const totalsRes = await pool.query(
      `SELECT 
                COALESCE(ROUND(SUM(total_price), 2), 0.00) AS total_sales,
                COUNT(*)::int AS total_transactions,
                COALESCE(ROUND(AVG(total_price), 2), 0.00) AS avg_price_per_transaction
             FROM order_history
             WHERE ${dateFilter}`,
      params
    );

    const transactionsByEmployeeRes = await pool.query(
      `SELECT e.employee_name, COUNT(*)::int AS transactions
             FROM order_history oh
             JOIN employees e ON oh.employee_id = e.employee_id
             WHERE ${dateFilter.replace(/date_time/g, 'oh.date_time')}
             GROUP BY e.employee_name
             ORDER BY transactions DESC`,
      params
    );

    return {
      date: targetDate || 'CURRENT_DATE',
      totalSales: totalsRes.rows[0]?.total_sales || '0.00',
      totalTransactions: totalsRes.rows[0]?.total_transactions || 0,
      avgPricePerTransaction: totalsRes.rows[0]?.avg_price_per_transaction || '0.00',
      incomeByHour: incomeByHourRes.rows,
      transactionsByHour: transactionsByHourRes.rows,
      transactionsByEmployee: transactionsByEmployeeRes.rows
    };
  } catch (err) {
    console.error('Error fetching X-Report:', err);
    throw err;
  }
}

async function getInventoryUsage(startDate, endDate) {
  try {
    const result = await pool.query(
      `SELECT pi.item_name, COUNT(pi.item_name)::int AS total_qty_used
             FROM order_history oh
             JOIN orders_products op ON oh.order_id = op.order_id
             JOIN products_items pi ON op.product_name = pi.product_name
             WHERE oh.date_time >= $1::date AND oh.date_time < ($2::date + INTERVAL '1 day')
             GROUP BY pi.item_name
             ORDER BY total_qty_used DESC`,
      [startDate, endDate]
    );
    return result.rows;
  } catch (err) {
    console.error('Error fetching inventory usage:', err);
    throw err;
  }
}

async function getOrderHistory(startDate, endDate, limit = 50) {
  try {
    let query = `SELECT order_id, employee_id, total_price, customer_name, customer_phone, sms_consent, order_status, date_time 
                     FROM order_history `;
    const params = [];
    if (startDate && endDate) {
      query += `WHERE date_time >= $1::date AND date_time < ($2::date + INTERVAL '1 day') `;
      params.push(startDate, endDate);
    }
    query += `ORDER BY order_id DESC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit) || 50);

    const result = await pool.query(query, params);
    return result.rows;
  } catch (err) {
    console.error('Error fetching order history:', err);
    throw err;
  }
}


/* CUSTOMER FUNCTIONS */

// Find a customer using their phone number
async function getCustomerByPhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return null;
  }

  try {
    const result = await pool.query(
      `SELECT customer_id, customer_name, phone_number
       FROM customers
       WHERE phone_number = $1`,
      [phone]
    );

    return result.rows[0] || null;

  } catch (err) {
    console.error('Error fetching customer by phone:', err);
    throw err;
  }
}

// Find customer by email
async function getCustomerByEmail(email) {
  if (!email || typeof email !== 'string') return null;
  const cleanEmail = email.trim().toLowerCase();
  try {
    const res = await pool.query(
      'SELECT customer_id, customer_name, email, phone_number FROM customers WHERE LOWER(email) = $1 LIMIT 1',
      [cleanEmail]
    );
    return res.rows[0] || null;
  } catch (err) {
    console.error('Error fetching customer by email:', err);
    throw err;
  }
}

// Find an existing customer or create a new one (supports email, phone, or both)
async function createOrFindCustomer(customerName, contact) {
  const name = (customerName || '').trim() || 'Guest';
  let email = null;
  let phone = null;

  if (typeof contact === 'string') {
    if (contact.includes('@')) {
      email = contact.trim().toLowerCase();
    } else {
      phone = contact.trim();
    }
  } else if (contact && typeof contact === 'object') {
    email = contact.email ? contact.email.trim().toLowerCase() : null;
    phone = contact.phone ? contact.phone.trim() : null;
  }

  try {
    // Look up by email first if provided
    if (email) {
      const existingEmail = await pool.query(
        'SELECT customer_id, customer_name, email, phone_number FROM customers WHERE LOWER(email) = $1 LIMIT 1',
        [email]
      );
      if (existingEmail.rowCount > 0) {
        if (name && name !== 'Guest' && name !== existingEmail.rows[0].customer_name) {
          const updated = await pool.query(
            'UPDATE customers SET customer_name = $1 WHERE customer_id = $2 RETURNING customer_id, customer_name, email, phone_number',
            [name, existingEmail.rows[0].customer_id]
          );
          return updated.rows[0];
        }
        return existingEmail.rows[0];
      }
    }

    // Look up by phone if provided
    if (phone) {
      const existingPhone = await pool.query(
        'SELECT customer_id, customer_name, email, phone_number FROM customers WHERE phone_number = $1 LIMIT 1',
        [phone]
      );
      if (existingPhone.rowCount > 0) {
        if (name && name !== 'Guest' && name !== existingPhone.rows[0].customer_name) {
          const updated = await pool.query(
            'UPDATE customers SET customer_name = $1 WHERE customer_id = $2 RETURNING customer_id, customer_name, email, phone_number',
            [name, existingPhone.rows[0].customer_id]
          );
          return updated.rows[0];
        }
        return existingPhone.rows[0];
      }
    }

    // Insert new customer record
    const result = await pool.query(
      `INSERT INTO customers (customer_name, email, phone_number)
       VALUES ($1, $2, $3)
       RETURNING customer_id, customer_name, email, phone_number`,
      [name, email, phone]
    );

    return result.rows[0];
  } catch (err) {
    console.error('Error creating or finding customer:', err);
    throw err;
  }
}


//BY FUNCTION

async function getManagerData() {
  const [inventory, products, employees, lowStock] = await Promise.all([
    getInventory(),
    getMenuItems(),
    getEmployees(),
    getLowStockItems()
  ]);

  return {
    inventory,
    products,
    employees,
    lowStock,
    dbName: process.env.PSQL_DATABASE || 'troupe_04_db',
    dbHost: process.env.PSQL_HOST || 'csce-315-db.engr.tamu.edu'
  };
}

module.exports = {
  // Getters
  getInventory,
  getMenuItems,
  getAddableItems,
  getAllItemNames,
  getConstituentItemsForProduct,
  getLowStockItems,
  getSalesReport,
  getOrderHistory,
  getOrderProducts,
  getOrderAddIns,
  getOrderStatus,
  getRecommendationFeedbackStats,
  getEmployees,
  getEmployeeByGithubId,
  getEmployeeById,
  getItems,
  getXReport,
  getInventoryUsage,
  getCustomerByPhone,
  getCustomerByEmail,
  createOrFindCustomer,

  // Setters
  addEmployee,
  updateEmployee,
  removeEmployee,
  addProduct,
  updateProductPrice,
  removeProduct,
  addItem,
  removeItem,
  addInventoryItem,
  updateInventoryStock,
  addProductWithItems,
  setProductConstituentItems,
  placeOrder,
  updateOrderStatus,
  saveRecommendationFeedback,

  // Screen-level data
  getManagerData
};
