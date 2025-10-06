USE payment_tracker;

INSERT INTO users (first_name, last_name, phone_number, email, username, password_hash)
VALUES
('Alex','Doe','1234567890','alex@example.com','alex', '$2a$10$abcdefghijklmnopqrstuv'),
('Sam','Lee','9999999999','sam@example.com','sam', '$2a$10$abcdefghijklmnopqrstuv');

INSERT INTO logins (user_id, last_login)
SELECT user_id, NOW() FROM users;

INSERT INTO categories (category_name) VALUES
('Groceries'),('Utilities'),('Rent'),('Entertainment'),('Travel');

INSERT INTO balances (user_id, amount) SELECT user_id, 1000.00 FROM users;

-- Sample bills DML
INSERT INTO bills (user_id, category_id, amount, bill_date, vendor_name, payment_method)
SELECT u.user_id, c.category_id, 120.50, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Local Mart', 'CARD'
FROM users u JOIN categories c ON c.category_name='Groceries' WHERE u.username='alex';

INSERT INTO bills (user_id, category_id, amount, bill_date, vendor_name, payment_method)
SELECT u.user_id, c.category_id, 55.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Power Co', 'BANK_TRANSFER'
FROM users u JOIN categories c ON c.category_name='Utilities' WHERE u.username='alex';

INSERT INTO bills (user_id, category_id, amount, bill_date, vendor_name, payment_method)
SELECT u.user_id, c.category_id, 700.00, DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'Landlord', 'UPI'
FROM users u JOIN categories c ON c.category_name='Rent' WHERE u.username='sam';

-- Nested query examples
-- Bills whose amount is above average for that user
SELECT b.* FROM bills b
WHERE b.amount > (
  SELECT AVG(amount) FROM bills WHERE user_id = b.user_id
);

-- GROUP BY with HAVING example: months where spend > 100
SELECT user_id, DATE_FORMAT(bill_date, '%Y-%m') ym, SUM(amount) total
FROM bills
GROUP BY user_id, ym
HAVING SUM(amount) > 100
ORDER BY total DESC;



