const form = document.getElementById('login-form');
const message = document.getElementById('login-message');
const button = document.getElementById('login-button');
const registerToggle = document.getElementById('register-toggle');
const registerForm = document.getElementById('register-form');
const registerMessage = document.getElementById('register-message');
const registerButton = document.getElementById('register-button');

if (localStorage.getItem('token') && localStorage.getItem('currentUser')) {
  window.location.href = 'index.html';
}

function showMessage(text, type = '') {
  message.textContent = text;
  message.className = `login-message ${type}`;
}

function showRegisterMessage(text, type = '') {
  registerMessage.textContent = text;
  registerMessage.className = `login-message ${type}`;
}

registerToggle.addEventListener('click', () => {
  const isOpen = !registerForm.hidden;
  registerForm.hidden = isOpen;
  registerToggle.setAttribute('aria-expanded', String(!isOpen));
});

const loginCallback = (responseStatus, responseData) => {
  console.log('responseStatus:', responseStatus);
  console.log('responseData:', responseData);

  button.disabled = false;
  button.textContent = 'Login';

  if (responseStatus === 0 || responseStatus >= 400) {
    showMessage(responseData.error?.message || 'Login failed.', 'error');
    return;
  }

  localStorage.setItem('token', responseData.token);
  localStorage.setItem('currentUser', JSON.stringify(responseData.user));
  showMessage(responseData.message || 'Login successful.', 'success');
  window.location.href = 'index.html';
};

const registerCallback = (responseStatus, responseData) => {
  console.log('responseStatus:', responseStatus);
  console.log('responseData:', responseData);

  registerButton.disabled = false;
  registerButton.textContent = 'Create Account';

  if (responseStatus === 0 || responseStatus >= 400) {
    showRegisterMessage(responseData.error?.message || 'Could not create account.', 'error');
    return;
  }

  showRegisterMessage(`Account created for ${responseData.username}. You can log in now.`, 'success');
  form.username.value = responseData.username;
  form.password.value = registerForm.password.value;
  registerForm.reset();
};

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const username = form.username.value.trim();
  const password = form.password.value;

  if (!username || !password) {
    showMessage('Please enter your username and password.', 'error');
    return;
  }

  button.disabled = true;
  button.textContent = 'Logging in...';
  showMessage('');

  const data = { username, password };
  fetchMethod(currentUrl + '/api/users/login', loginCallback, 'POST', data);
});

registerForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const username = registerForm.username.value.trim();
  const password = registerForm.password.value;
  const adventurerClass = registerForm.elements.class.value;

  if (!username || !password || !adventurerClass) {
    showRegisterMessage('Please fill in all account details.', 'error');
    return;
  }

  registerButton.disabled = true;
  registerButton.textContent = 'Creating...';
  showRegisterMessage('');

  const data = {
    username,
    password,
    class: adventurerClass,
  };

  fetchMethod(currentUrl + '/api/users', registerCallback, 'POST', data);
});
