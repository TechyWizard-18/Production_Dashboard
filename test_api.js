const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/service-calls',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log('Status:', res.statusCode);
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log('Response:', JSON.stringify(json, null, 2).substring(0, 1000));
      console.log('Total records:', json.count);
    } catch (e) {
      console.log('Raw response:', data.substring(0, 1000));
    }
  });
});

req.on('error', (e) => {
  console.error('Error:', e.message);
});

req.end();

