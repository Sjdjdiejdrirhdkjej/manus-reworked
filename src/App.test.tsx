import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import App from './App';
import * as mistral from './services/mistral';

describe('App', () => {
  it('should remove typing indicator on chat response failure', async () => {
    // Mock the getChatResponse function to simulate a failure after a short delay
    vi.spyOn(mistral, 'getChatResponse').mockImplementation(
      () =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Failed to fetch')), 100)
        )
    );

    render(<App />);

    const input = screen.getByPlaceholderText('Type your message...');
    const sendButton = screen.getByText('Send');

    // Simulate user sending a message
    fireEvent.change(input, { target: { value: 'Hello' } });
    fireEvent.click(sendButton);

    // Check that the typing indicator is initially present
    expect(await screen.findByText(/Manus is typing/)).toBeInTheDocument();

    // Wait for the error message to appear
    const errorMessage = await screen.findByText('Error: Failed to fetch');
    expect(errorMessage).toBeInTheDocument();

    // Check that the typing indicator is removed
    expect(screen.queryByText(/Manus is typing/)).not.toBeInTheDocument();
  });
});
