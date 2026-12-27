'use client';

import { useState, type FormEvent } from 'react';
import { submitContactMessage } from '@/frontend/features/storefront/api';
import styles from './BrandPage.module.css';
import TextInput from './TextInput';
import Textarea from './Textarea';

function validateContact(name: string, email: string, message: string): string | null {
  if (name.trim().length < 2) {
    return 'Name must be at least 2 characters';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Please provide a valid email address';
  }
  if (message.trim().length < 10) {
    return 'Message must be at least 10 characters';
  }
  return null;
}

/** Contact form with client validation and loading, success and error states. */
export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const validationError = validateContact(name, email, message);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const result = await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSuccess(result.message);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send your message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form className={styles.contactForm} id="contactForm" onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="alert alert-error text-sm" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success text-sm" role="status">
          {success}
        </div>
      )}

      <div className={styles.formGroup}>
        <label htmlFor="name" className="text-base-content/70">Your Name</label>
        <TextInput
          type="text"
          id="name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={isLoading}
          maxLength={100}
          className="border-primary/20 text-base-content focus:border-primary disabled:opacity-50"
        />
      </div>
      <div className={styles.formGroup}>
        <label htmlFor="email" className="text-base-content/70">Email</label>
        <TextInput
          type="email"
          id="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isLoading}
          maxLength={254}
          className="border-primary/20 text-base-content focus:border-primary disabled:opacity-50"
        />
      </div>
      <div className={styles.formGroup}>
        <label htmlFor="message" className="text-base-content/70">Message</label>
        <Textarea
          id="message"
          name="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          disabled={isLoading}
          maxLength={5000}
          className="border-primary/20 text-base-content focus:border-primary disabled:opacity-50"
        />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        aria-busy={isLoading}
        className={`${styles.btn} ${styles.btnDark} ${styles.submitBtn} bg-base-content text-base-100 border-base-content hover:bg-primary hover:border-primary disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isLoading ? (
          <>
            <span className="loading loading-spinner loading-sm" aria-hidden="true" />
            Sending...
          </>
        ) : (
          'Send Message'
        )}
      </button>
    </form>
  );
}
