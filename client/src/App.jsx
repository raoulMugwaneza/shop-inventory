import { useState, useEffect } from 'react'
import './App.css'

function App(){
  useEffect(() => {
    fetch('http://localhost:3000')
    .then(res => res.text())
    .then(data => console.log('Got data:', data))
    .catch(err => console.error('Fetch failed:', err));
  }, []); 

  return (
    <div>
      <h1>Shop Inventory</h1>
    </div>
  ); 
}

export default App; 