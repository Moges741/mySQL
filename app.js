const express = require("express");
const app = express();
const mysql = require("mysql2");
const cors = require("cors");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// ---------- DATABASE CONNECTION ----------
const makeConnection = mysql.createConnection({
  host: "localhost",
  user: "myDBUser",
  password: "123456",
  database: "mydatabase",
  port: 3306,
  multipleStatements: true,
});

makeConnection.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err);
    return;
  }
  console.log("Connected to MySQL database...");
});

// ---------- INSTALL DATABASE TABLES ----------
app.get("/install", (req, res) => {
  const queries = `
    CREATE TABLE IF NOT EXISTS Products(
      product_id INT AUTO_INCREMENT PRIMARY KEY,
      product_name VARCHAR(200) NOT NULL,
      product_url VARCHAR(200) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ProductDescription(
      description_id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      product_brief_description VARCHAR(200) NOT NULL,
      product_description VARCHAR(200) NOT NULL,
      product_img VARCHAR(200) NOT NULL,
      product_link VARCHAR(200) NOT NULL,
      FOREIGN KEY (product_id) REFERENCES Products(product_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ProductPrice(
      price_id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      starting_price VARCHAR(100) NOT NULL,
      price_range VARCHAR(100) NOT NULL,
      FOREIGN KEY (product_id) REFERENCES Products(product_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Users(
      user_id INT AUTO_INCREMENT PRIMARY KEY,
      user_name VARCHAR(200) NOT NULL,
      user_password VARCHAR(100) NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS Orders(
      order_id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      user_id INT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES Products(product_id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
    );
  `;

  makeConnection.query(queries, (err) => {
    if (err) {
      console.error("Error creating tables:", err);
      return res.status(500).send("Failed to create tables.");
    }
    res.send("Tables created successfully!");
  });
});

// ---------- INSERT iPhone PRODUCT ----------
app.post("/addiphones", (req, res) => {
  const {
    product_name,
    product_url,
    product_link,
    product_img,
    product_brief_description,
    product_description,
    starting_price,
    price_range,
    user_name,
    user_password,
  } = req.body;

  const insertProduct = `INSERT INTO Products (product_name, product_url) VALUES (?, ?)`;

  makeConnection.query(
    insertProduct,
    [product_name, product_url],
    (err, result) => {
      if (err)
        return res
          .status(500)
          .json({ message: "Product insertion error", error: err });

      const productId = result.insertId;

      const insertDescription = `INSERT INTO ProductDescription (product_id, product_description, product_brief_description, product_img, product_link) VALUES (?, ?, ?, ?, ?)`;
      const insertPrice = `INSERT INTO ProductPrice (product_id, starting_price, price_range) VALUES (?, ?, ?)`;
      const insertUser = `INSERT INTO Users (user_name, user_password) VALUES (?, ?)`;

      makeConnection.query(insertDescription, [
        productId,
        product_description,
        product_brief_description,
        product_img,
        product_link,
      ]);
      makeConnection.query(insertPrice, [
        productId,
        starting_price,
        price_range,
      ]);

      makeConnection.query(
        insertUser,
        [user_name, user_password],
        (err, userResult) => {
          if (err)
            return res
              .status(500)
              .json({ message: "User insertion error", error: err });

          const userId = userResult.insertId;
          const insertOrder = `INSERT INTO Orders (product_id, user_id) VALUES (?, ?)`;

          makeConnection.query(insertOrder, [productId, userId], (err) => {
            if (err)
              return res
                .status(500)
                .json({ message: "Order insertion error", error: err });
            res.status(200).send("Data inserted successfully into all tables!");
          });
        }
      );
    }
  );
});
// ---------- VIEW ALL RECORDS ----------
app.get("/viewall", (req, res) => {
  const sql = `
    SELECT * FROM Products;
    SELECT * FROM ProductDescription;
    SELECT * FROM ProductPrice;
    SELECT * FROM Orders;
    SELECT * FROM Users;
  `;
  makeConnection.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching data:", err);
      return res
        .status(500)
        .json({ message: "Error fetching data", error: err });
    }

    res.json({
      products: results[0],
      productDescriptions: results[1],
      productPrices: results[2],
      orders: results[3],
      users: results[4],
    })
    console.log(
      results[0],
      "\n",
      results[1],
      "\n",
      results[2],
      "\n",
      results[3],
      "\n",
      results[4],
    );
  });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
