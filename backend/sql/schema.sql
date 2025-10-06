-- DDL: Database and tables, constraints, indexes
CREATE DATABASE IF NOT EXISTS payment_tracker;
USE payment_tracker;

-- Drop if exist to ease idempotent setup
DROP TABLE IF EXISTS balance_audit;
DROP TABLE IF EXISTS bills;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS balances;
DROP TABLE IF EXISTS logins;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone_number VARCHAR(20),
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE logins (
  user_id INT PRIMARY KEY,
  last_login DATETIME,
  CONSTRAINT fk_logins_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE balances (
  balance_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bal_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT uc_user UNIQUE (user_id)
);

CREATE TABLE bills (
  bill_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT,
  amount DECIMAL(12,2) NOT NULL CHECK (amount >= 0),
  bill_date DATE NOT NULL,
  vendor_name VARCHAR(255),
  payment_method ENUM('CASH','CARD','UPI','BANK_TRANSFER') DEFAULT 'CARD',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bill_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_bill_category FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

-- Indexes for performance (extra concept beyond required):
CREATE INDEX idx_bills_user_date ON bills(user_id, bill_date DESC);
CREATE INDEX idx_bills_category ON bills(category_id);

-- View: user bills with category and running balance impact example
CREATE OR REPLACE VIEW v_user_bills AS
SELECT b.bill_id, b.user_id, u.username, c.category_name, b.amount, b.bill_date, b.vendor_name, b.payment_method
FROM bills b
JOIN users u ON u.user_id = b.user_id
LEFT JOIN categories c ON c.category_id = b.category_id;

-- View: monthly spending summary per user
CREATE OR REPLACE VIEW v_monthly_spend AS
SELECT b.user_id,
       DATE_FORMAT(b.bill_date, '%Y-%m') AS ym,
       SUM(b.amount) AS total_amount,
       COUNT(*) AS num_bills
FROM bills b
GROUP BY b.user_id, ym;

-- Assertion-equivalent using a CHECK with trigger (MySQL lacks ASSERTION):
-- Invariant: balances.amount must never be negative

DELIMITER $$
CREATE TRIGGER trg_balance_non_negative
BEFORE UPDATE ON balances
FOR EACH ROW
BEGIN
  IF NEW.amount < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Balance cannot be negative';
  END IF;
END$$
DELIMITER ;

-- Trigger: when a bill is inserted, decrease user balance and write audit
CREATE TABLE balance_audit (
  audit_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  delta DECIMAL(12,2) NOT NULL,
  new_amount DECIMAL(12,2) NOT NULL,
  occurred_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

DELIMITER $$
CREATE TRIGGER trg_bill_insert_update_balance
AFTER INSERT ON bills
FOR EACH ROW
BEGIN
  UPDATE balances SET amount = amount - NEW.amount WHERE user_id = NEW.user_id;
  INSERT INTO balance_audit (user_id, delta, new_amount)
  SELECT user_id, -NEW.amount, amount FROM balances WHERE user_id = NEW.user_id;
END$$
DELIMITER ;

-- Extra concept: Stored procedure as an additional 5% concept
DELIMITER $$
CREATE PROCEDURE sp_top_categories(IN p_user_id INT, IN p_limit INT)
BEGIN
  SELECT c.category_name, SUM(b.amount) AS total
  FROM bills b
  LEFT JOIN categories c ON c.category_id = b.category_id
  WHERE b.user_id = p_user_id
  GROUP BY c.category_name
  HAVING total > 0
  ORDER BY total DESC
  LIMIT p_limit;
END$$
DELIMITER ;



