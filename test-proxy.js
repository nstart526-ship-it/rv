// quick test of /api/chat using dynamic import of node-fetch
(async() => {
  const {default: fetch} = await import('node-fetch');
  try {
    const res = await fetch('http://localhost:8080/api/chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        model: 'arcee-ai/trinity-large-preview:free',
        messages: [{role:'system', content:'test'}, {role:'user', content:'hello'}]
      })
    });
    const data = await res.text();
    console.log('response', data);
  } catch (err) {
    console.error('error', err);
  }
})();
