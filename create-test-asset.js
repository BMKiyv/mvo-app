const http = require('http');
const postData = JSON.stringify({
    assetTypeId: 1,
    inventoryNumber: "RET-TEST-001",
    unit_cost: 12000,
    purchase_date: "2026-03-15",
    quantity: 1,
    current_employee_id: 99901 // Андрій Синій
});
const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/asset-instances',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
    }
};
const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => console.log('Response:', data));
});
req.on('error', (e) => console.error(e));
req.write(postData);
req.end();
