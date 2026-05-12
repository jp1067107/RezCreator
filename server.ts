import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin (relies on ADC in Cloud Run or setting GOOGLE_APPLICATION_CREDENTIALS)
try {
  if (getApps().length === 0) {
    initializeApp();
    console.log('Firebase Admin initialized.');
  }
} catch (error) {
  console.error('Failed to initialize Firebase Admin:', error);
}

const db = getFirestore();

const app = express();
const PORT = 3000;

app.use(express.json());

// Cakto Webhook Endpoint
// Cakto generally sends a JSON payload with an event name and transaction/subscription details.
app.post('/api/webhook/cakto', async (req, res) => {
  try {
    const payload = req.body;
    console.log('Received Cakto Webhook:', JSON.stringify(payload, null, 2));

    // Example payload structure (adapt according to official Cakto docs)
    // { event: 'payment.approved', data: { customer: { email: '...' } } }
    
    // As documentation is not fully provided, we will capture the email from common paths:
    const email = payload?.data?.customer?.email || payload?.customer?.email || payload?.email;
    const event = payload?.event || payload?.status;

    if (!email) {
      console.warn('Cakto Webhook: No email found in payload.');
      res.status(400).send('Bad Request: Missing customer email reference');
      return;
    }

    // Typical positive events that mean the user should have an active subscription
    const activeEvents = ['payment.approved', 'subscription.active', 'approved', 'paid'];
    const inactiveEvents = ['subscription.canceled', 'subscription.past_due', 'refunded', 'chargeback'];

    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('email', '==', email).get();

    if (snapshot.empty) {
      console.warn(`Cakto Webhook: No user found with email ${email}`);
      res.status(404).send('Not Found: User not found');
      return;
    }

    const userDoc = snapshot.docs[0];

    if (activeEvents.includes(event)) {
      await userDoc.ref.update({ subscriptionStatus: 'active' });
      console.log(`Updated user ${email} subscription to active`);
    } else if (inactiveEvents.includes(event)) {
      await userDoc.ref.update({ subscriptionStatus: 'inactive' });
      console.log(`Updated user ${email} subscription to inactive`);
    } else {
      console.log(`Cakto Webhook: Unhandled event ${event}`);
    }

    res.status(200).json({ received: true });
  } catch (err: any) {
    console.error(`Error processing Cakto webhook: ${err.message}`);
    res.status(500).send('Internal Server Error');
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
