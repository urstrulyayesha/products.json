// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PRODUCTS_FILE = path.join(__dirname, 'products.json');

// Middleware to parse JSON bodies
app.use(express.json());

// Helper function to read products from file
const readProducts = () => {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) {
      return [];
    }
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error reading products file:', error);
    return [];
  }
};

// Helper function to write products to file
const writeProducts = (products) => {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing products file:', error);
    throw error;
  }
};

// GET /products - Return all products
app.get('/products', (req, res) => {
  try {
    const products = readProducts();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read products' });
  }
});

// GET /products/instock - Return only in-stock products
app.get('/products/instock', (req, res) => {
  try {
    const products = readProducts();
    const inStockProducts = products.filter(product => product.inStock === true);
    res.json(inStockProducts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read products' });
  }
});

// POST /products - Create a new product
app.post('/products', (req, res) => {
  const { name, price, inStock } = req.body;

  // Validate required fields
  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json({ error: 'Name is required and must be a non-empty string' });
  }
  if (typeof price !== 'number' || price < 0) {
    return res.status(400).json({ error: 'Price is required and must be a non-negative number' });
  }
  if (typeof inStock !== 'boolean') {
    return res.status(400).json({ error: 'inStock is required and must be a boolean' });
  }

  try {
    const products = readProducts();
    
    // Generate auto-incremented ID
    const maxId = products.reduce((max, product) => Math.max(max, product.id), 0);
    const newId = maxId + 1;
    
    const newProduct = {
      id: newId,
      name: name.trim(),
      price,
      inStock
    };
    
    products.push(newProduct);
    writeProducts(products);
    
    res.status(201).json(newProduct);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /products/:id - Update an existing product
app.put('/products/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }
  
  const { name, price, inStock } = req.body;
  
  // Validate at least one field is provided
  if (name === undefined && price === undefined && inStock === undefined) {
    return res.status(400).json({ error: 'At least one field (name, price, or inStock) must be provided for update' });
  }
  
  // Validate provided fields
  if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
    return res.status(400).json({ error: 'Name must be a non-empty string' });
  }
  if (price !== undefined && (typeof price !== 'number' || price < 0)) {
    return res.status(400).json({ error: 'Price must be a non-negative number' });
  }
  if (inStock !== undefined && typeof inStock !== 'boolean') {
    return res.status(400).json({ error: 'inStock must be a boolean' });
  }
  
  try {
    const products = readProducts();
    const productIndex = products.findIndex(product => product.id === id);
    
    if (productIndex === -1) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Update only provided fields
    if (name !== undefined) products[productIndex].name = name.trim();
    if (price !== undefined) products[productIndex].price = price;
    if (inStock !== undefined) products[productIndex].inStock = inStock;
    
    writeProducts(products);
    res.json(products[productIndex]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /products/:id - Delete a product
app.delete('/products/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }
  
  try {
    const products = readProducts();
    const productIndex = products.findIndex(product => product.id === id);
    
    if (productIndex === -1) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    const deletedProduct = products.splice(productIndex, 1)[0];
    writeProducts(products);
    
    res.json({ message: `Product "${deletedProduct.name}" deleted successfully` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Handle 404 for undefined routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Products file: ${PRODUCTS_FILE}`);
});