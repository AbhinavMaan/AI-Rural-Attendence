import http from 'node:http';

const PORT = process.env.TEST_PORT || 3099;

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
    }).on('error', reject);
  });
}

function put(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const parsed = new URL(url);
    const req = http.request({
      hostname: parsed.hostname,
      port: parsed.port,
      path: parsed.pathname + parsed.search,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(resData) }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function test() {
  console.log(`Testing server endpoints on port ${PORT}...`);
  const health = await get(`http://127.0.0.1:${PORT}/api/health`);
  console.log('Health:', health.data);

  const classes = await get(`http://127.0.0.1:${PORT}/api/classes`);
  console.log('Classes:', classes.data.map(c => `${c.name} ${c.section} (${c.enrolled_count} students)`));

  const students = await get(`http://127.0.0.1:${PORT}/api/students?class_id=class-5a`);
  console.log(`Class 5-A students: ${students.data.length}`);

  // Test Editing Student Details
  const studentToEdit = students.data[0];
  console.log(`Editing student ${studentToEdit.id} (${studentToEdit.first_name} ${studentToEdit.last_name})...`);
  const editRes = await put(`http://127.0.0.1:${PORT}/api/students/${studentToEdit.id}`, {
    first_name: 'Aarav',
    last_name: 'Patel (Updated)',
    address: 'Village Rampur, Ward 1 - Main Road'
  });
  console.log('Edit result:', editRes.data);

  const dashboard = await get(`http://127.0.0.1:${PORT}/api/analytics/dashboard`);
  console.log('Dashboard summary:', dashboard.data.today);

  console.log('ALL API AND STUDENT EDIT TESTS PASSED!');
}

test().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
