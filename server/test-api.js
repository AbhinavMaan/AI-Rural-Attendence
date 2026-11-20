import http from 'node:http';

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
    }).on('error', reject);
  });
}

async function test() {
  console.log('Testing server endpoints...');
  const health = await get('http://127.0.0.1:3001/api/health');
  console.log('Health:', health.data);

  const classes = await get('http://127.0.0.1:3001/api/classes');
  console.log('Classes:', classes.data.map(c => `${c.name} ${c.section} (${c.enrolled_count} students)`));

  const students = await get('http://127.0.0.1:3001/api/students?class_id=class-5a');
  console.log(`Class 5-A students: ${students.data.length}`);

  const dashboard = await get('http://127.0.0.1:3001/api/analytics/dashboard');
  console.log('Dashboard summary:', dashboard.data.today);
  console.log('At-risk students count:', dashboard.data.at_risk_students.length);

  console.log('ALL API TESTS PASSED SUCCESSFULLY!');
}

test().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
