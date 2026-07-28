function fetchMethod(url, callback, method = 'GET', data = null, token = null) {
  console.log('fetchMethod:', url, method, data, token);

  const headers = {};

  if (data) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  const options = {
    method: method.toUpperCase(),
    headers,
  };

  if (method.toUpperCase() !== 'GET' && data !== null) {
    options.body = JSON.stringify(data);
  }

  fetch(url, options)
    .then((response) => {
      if (response.status === 204) {
        callback(response.status, {});
      } else {
        response.json().then((responseData) => callback(response.status, responseData));
      }
    })
    .catch((error) => {
      console.error(`Error from ${method} ${url}:`, error);
      callback(0, { error: { message: 'Could not connect to the server.' } });
    });
}
