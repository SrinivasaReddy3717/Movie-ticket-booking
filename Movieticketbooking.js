// Navigation handling
const navLinks = document.querySelectorAll('.nav-link[data-page]');
const pageSections = document.querySelectorAll('.page-section');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const navMenu = document.getElementById('navMenu');

mobileMenuBtn.addEventListener('click', () => {
  navMenu.classList.toggle('show');
});

navLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const targetPage = link.dataset.page;
    if (!targetPage) return;

    navLinks.forEach(l => l.classList.remove('active'));
    link.classList.add('active');

    pageSections.forEach(section => {
      if (section.id === targetPage) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    if (targetPage === 'booking') {
      resetBookingForm();
      hidePaymentSection();
      hideFinalConfirmation();
    }

    navMenu.classList.remove('show');
  });
});

// Seat booking logic
const seatsContainer = document.querySelector('.seats-container');
const ticketsInput = document.getElementById('tickets-input');
const ticketTypeSelect = document.getElementById('ticket-type-select');
const movieSelect = document.getElementById('movie-select');
const showtimeSelect = document.getElementById('showtime-select');

const summaryMovie = document.getElementById('summary-movie');
const summaryTime = document.getElementById('summary-time');
const summaryTickets = document.getElementById('summary-tickets');
const summarySeats = document.getElementById('summary-seats');
const totalAmount = document.getElementById('total-amount');

const paymentSection = document.getElementById('payment-section');
const paymentTimerDisplay = document.getElementById('payment-timer');
const paymentMethods = document.querySelectorAll('.payment-method');
const paymentForm = document.getElementById('payment-form');
const paymentConfirmBtn = document.getElementById('payment-confirm-btn');
const finalConfirmation = document.getElementById('final-confirmation');

const MAX_TICKETS = 6;
const ROWS = ['A', 'B', 'C', 'D', 'E'];
const COLS = 8;

let bookedSeats = new Set(['A3', 'B5', 'C1', 'D7', 'E2']); // example booked seats
let selectedSeats = new Set();

function generateSeats() {
  seatsContainer.innerHTML = '';
  for (let r = 0; r < ROWS.length; r++) {
    const rowDiv = document.createElement('div');
    rowDiv.classList.add('seat-row');
    for (let c = 1; c <= COLS; c++) {
      const seatId = ROWS[r] + c;
      const seat = document.createElement('div');
      seat.classList.add('seat');
      seat.dataset.seatId = seatId;
      seat.title = seatId;
      if (bookedSeats.has(seatId)) {
        seat.classList.add('booked');
      }
      seat.addEventListener('click', () => toggleSeat(seat));
      rowDiv.appendChild(seat);
    }
    seatsContainer.appendChild(rowDiv);
  }
}

function toggleSeat(seat) {
  if (seat.classList.contains('booked')) return;
  if (seat.classList.contains('selected')) {
    seat.classList.remove('selected');
    selectedSeats.delete(seat.dataset.seatId);
  } else {
    if (selectedSeats.size >= Number(ticketsInput.value)) {
      alert(`You can only select up to ${ticketsInput.value} seats.`);
      return;
    }
    seat.classList.add('selected');
    selectedSeats.add(seat.dataset.seatId);
  }
  updateSummary();
}

function updateSummary() {
  summaryMovie.textContent = movieSelect.value || '-';
  summaryTime.textContent = showtimeSelect.value || '-';
  summaryTickets.textContent = ticketsInput.value || '0';
  summarySeats.textContent = selectedSeats.size > 0 ? Array.from(selectedSeats).sort().join(', ') : '-';

  const pricePerTicket = ticketTypeSelect.value === 'premium' ? 350 : 200;
  const total = pricePerTicket * selectedSeats.size;
  totalAmount.textContent = `₹${total}`;
}

function resetBookingForm() {
  movieSelect.value = '';
  showtimeSelect.value = '';
  ticketsInput.value = 1;
  ticketTypeSelect.value = 'normal';
  selectedSeats.clear();
  generateSeats();
  updateSummary();
  hidePaymentSection();
  hideFinalConfirmation();
}

// Update summary on input changes
[movieSelect, showtimeSelect, ticketsInput, ticketTypeSelect].forEach(el => {
  el.addEventListener('change', () => {
    const maxSeats = Number(ticketsInput.value);
    if (selectedSeats.size > maxSeats) {
      alert(`Reducing number of tickets. Deselecting extra seats.`);
      const seatsArray = Array.from(selectedSeats);
      for (let i = maxSeats; i < seatsArray.length; i++) {
        const seatId = seatsArray[i];
        selectedSeats.delete(seatId);
        const seatElem = document.querySelector(`.seat[data-seat-id="${seatId}"]`);
        if (seatElem) seatElem.classList.remove('selected');
      }
    }
    updateSummary();
  });
});

// Clicking movie cards on home or movies page navigates to booking page and preselects movie
document.querySelectorAll('.movie-card.nav-link').forEach(card => {
  card.addEventListener('click', () => {
    const movieName = card.dataset.movie;
    document.querySelector('.nav-link.active').classList.remove('active');
    document.querySelector('a[data-page="booking"]').classList.add('active');
    pageSections.forEach(section => section.classList.remove('active'));
    document.getElementById('booking').classList.add('active');
    movieSelect.value = movieName;
    generateSeats();
    selectedSeats.clear();
    updateSummary();
    hidePaymentSection();
    hideFinalConfirmation();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

// Initialize seats on page load
generateSeats();
updateSummary();

// Booking form submission - show payment section instead of immediate confirmation
const bookingForm = document.getElementById('booking-form');

bookingForm.addEventListener('submit', e => {
  e.preventDefault();

  if (!movieSelect.value) {
    alert('Please select a movie.');
    return;
  }
  if (!showtimeSelect.value) {
    alert('Please select a showtime.');
    return;
  }
  if (selectedSeats.size !== Number(ticketsInput.value)) {
    alert(`Please select exactly ${ticketsInput.value} seat(s).`);
    return;
  }

  showPaymentSection();
});

// Payment timer variables
let paymentTimerInterval = null;
const PAYMENT_TIME_LIMIT = 10 * 60; // 10 minutes in seconds
let paymentTimeRemaining = PAYMENT_TIME_LIMIT;

function startPaymentTimer() {
  paymentTimeRemaining = PAYMENT_TIME_LIMIT;
  updateTimerDisplay();
  paymentTimerDisplay.style.display = 'block';
  enablePaymentInputs(true);

  if (paymentTimerInterval) clearInterval(paymentTimerInterval);

  paymentTimerInterval = setInterval(() => {
    paymentTimeRemaining--;
    if (paymentTimeRemaining <= 0) {
      clearInterval(paymentTimerInterval);
      paymentTimerDisplay.textContent = 'Payment time expired. Please restart booking.';
      enablePaymentInputs(false);
      return;
    }
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay() {
  const minutes = Math.floor(paymentTimeRemaining / 60);
  const seconds = paymentTimeRemaining % 60;
  paymentTimerDisplay.textContent = `Time Remaining: ${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
}

function enablePaymentInputs(enable) {
  // Enable/disable payment form inputs and confirm button
  const inputs = paymentForm.querySelectorAll('input');
  inputs.forEach(input => input.disabled = !enable);
  paymentConfirmBtn.disabled = !enable;
  if (enable) {
    paymentConfirmBtn.textContent = 'Confirm Payment';
  } else {
    paymentConfirmBtn.textContent = 'Payment Disabled';
  }
}

function showPaymentSection() {
  paymentSection.style.display = 'block';
  paymentForm.innerHTML = '';
  selectedPaymentMethod = null;
  paymentMethods.forEach(pm => pm.classList.remove('selected'));
  paymentConfirmBtn.style.display = 'none';
  hideFinalConfirmation();
  window.scrollTo({ top: paymentSection.offsetTop, behavior: 'smooth' });

  startPaymentTimer();
}

function hidePaymentSection() {
  paymentSection.style.display = 'none';
  paymentForm.innerHTML = '';
  selectedPaymentMethod = null;
  paymentTimerDisplay.style.display = 'none';
  if (paymentTimerInterval) {
    clearInterval(paymentTimerInterval);
    paymentTimerInterval = null;
  }
}

function hideFinalConfirmation() {
  finalConfirmation.style.display = 'none';
  finalConfirmation.textContent = '';
}

let selectedPaymentMethod = null;

// Payment method selection
paymentMethods.forEach(pm => {
  pm.addEventListener('click', () => {
    paymentMethods.forEach(p => p.classList.remove('selected'));
    pm.classList.add('selected');
    selectedPaymentMethod = pm.dataset.method;
    renderPaymentFields(selectedPaymentMethod);
    paymentConfirmBtn.style.display = 'block';
  });
});

function renderPaymentFields(method) {
  paymentForm.innerHTML = '';
  if (method === 'debit' || method === 'credit') {
    paymentForm.innerHTML = `
      <label for="card-number">${method === 'debit' ? 'Debit' : 'Credit'} Card Number</label>
      <input type="text" id="card-number" maxlength="16" placeholder="1234 5678 9012 3456" required pattern="\\d{16}" title="Enter 16 digit card number" />
      <label for="card-name">Name on Card</label>
      <input type="text" id="card-name" placeholder="Cardholder Name" required />
      <label for="expiry-date">Expiry Date (MM/YY)</label>
      <input type="text" id="expiry-date" placeholder="MM/YY" required pattern="^(0[1-9]|1[0-2])\\/\\d{2}$" title="Enter expiry date in MM/YY format" />
      <label for="cvv">CVV</label>
      <input type="password" id="cvv" maxlength="3" placeholder="123" required pattern="\\d{3}" title="Enter 3 digit CVV" />
    `;
  } else if (method === 'upi') {
    paymentForm.innerHTML = `
      <label for="upi-id">UPI ID</label>
      <input type="text" id="upi-id" placeholder="example@bank" required />
    `;
  } else if (method === 'netbanking') {
    paymentForm.innerHTML = `
      <label for="bank-name">Bank Name</label>
      <input type="text" id="bank-name" placeholder="Your Bank Name" required />
      <label for="account-number">Account Number</label>
      <input type="text" id="account-number" placeholder="Account Number" required />
      <label for="ifsc-code">IFSC Code</label>
      <input type="text" id="ifsc-code" placeholder="IFSC Code" required />
    `;
  }
}

// Payment confirmation
paymentConfirmBtn.addEventListener('click', () => {
  if (!selectedPaymentMethod) {
    alert('Please select a payment method.');
    return;
  }

  const inputs = paymentForm.querySelectorAll('input');
  for (const input of inputs) {
    if (!input.checkValidity()) {
      alert(input.title || 'Please fill out the payment details correctly.');
      input.focus();
      return;
    }
  }

  paymentConfirmBtn.disabled = true;
  paymentConfirmBtn.textContent = 'Processing...';

  setTimeout(() => {
    paymentConfirmBtn.disabled = false;
    paymentConfirmBtn.textContent = 'Confirm Payment';

    selectedSeats.forEach(seatId => bookedSeats.add(seatId));

    alert(`Booking confirmed for ${movieSelect.value} at ${showtimeSelect.value}.\nSeats: ${Array.from(selectedSeats).sort().join(', ')}\nTotal: ${totalAmount.textContent}`);

    resetBookingForm();
    hidePaymentSection();

    window.scrollTo({ top: finalConfirmation.offsetTop, behavior: 'smooth' });

    // Clear timer on successful payment
    if (paymentTimerInterval) {
      clearInterval(paymentTimerInterval);
      paymentTimerInterval = null;
    }
  }, 1500);
});

// Signup and Login modal logic
const signupBtn = document.getElementById('signupBtn');
const loginBtn = document.getElementById('loginBtn');
const signupModal = document.getElementById('signup-modal');
const loginModal = document.getElementById('login-modal');
const signupCloseBtn = document.getElementById('signupCloseBtn');
const loginCloseBtn = document.getElementById('loginCloseBtn');
const signupForm = document.getElementById('signup-form');
const loginForm = document.getElementById('login-form');
const switchToLoginLink = document.getElementById('switchToLogin');
const switchToSignupLink = document.getElementById('switchToSignup');

// Show signup modal
signupBtn.addEventListener('click', e => {
  e.preventDefault();
  signupModal.style.display = 'flex';
  loginModal.style.display = 'none';
});

// Show login modal
loginBtn.addEventListener('click', e => {
  e.preventDefault();
  loginModal.style.display = 'flex';
  signupModal.style.display = 'none';
});

// Close signup modal
signupCloseBtn.addEventListener('click', () => {
  signupModal.style.display = 'none';
  signupForm.reset();
});

// Close login modal
loginCloseBtn.addEventListener('click', () => {
  loginModal.style.display = 'none';
  loginForm.reset();
});

// Close modal on clicking outside modal content
signupModal.addEventListener('click', e => {
  if (e.target === signupModal) {
    signupModal.style.display = 'none';
    signupForm.reset();
  }
});
loginModal.addEventListener('click', e => {
  if (e.target === loginModal) {
    loginModal.style.display = 'none';
    loginForm.reset();
  }
});

// Switch from signup to login
switchToLoginLink.addEventListener('click', e => {
  e.preventDefault();
  signupModal.style.display = 'none';
  signupForm.reset();
  loginModal.style.display = 'flex';
});

// Switch from login to signup
switchToSignupLink.addEventListener('click', e => {
  e.preventDefault();
  loginModal.style.display = 'none';
  loginForm.reset();
  signupModal.style.display = 'flex';
});

// Signup form submission
signupForm.addEventListener('submit', e => {
  e.preventDefault();

  const name = signupForm['signup-name'].value.trim();
  const email = signupForm['signup-email'].value.trim();
  const password = signupForm['signup-password'].value.trim();

  if (name.length < 3) {
    alert('Please enter a valid full name (at least 3 characters).');
    return;
  }
  if (!validateEmail(email)) {
    alert('Please enter a valid email address.');
    return;
  }
  if (password.length < 6) {
    alert('Password must be at least 6 characters.');
    return;
  }

  alert('Signup successful! You can now login.');
  signupModal.style.display = 'none';
  signupForm.reset();
  loginModal.style.display = 'flex';
});

// Login form submission
loginForm.addEventListener('submit', e => {
  e.preventDefault();

  const email = loginForm['login-email'].value.trim();
  const password = loginForm['login-password'].value.trim();

  if (!validateEmail(email)) {
    alert('Please enter a valid email address.');
    return;
  }
  if (password.length < 6) {
    alert('Password must be at least 6 characters.');
    return;
  }

  // For demo, just alert success
  alert('Login successful! Welcome back.');
  loginModal.style.display = 'none';
  loginForm.reset();
});

// Simple email validation
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.toLowerCase());
}
