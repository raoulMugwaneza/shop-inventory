const express = require('express');
const cors = require('cors'); 
const productsRouter = require('./routes/products');
const categoriesRouter = require('./routes/categories');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json()); 

app.get('/', (req, res) => {
    res.send('Shop Inventory API is running');
}); 

app.use('/products', productsRouter);
app.use('/categories', categoriesRouter);

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`)
}); 
