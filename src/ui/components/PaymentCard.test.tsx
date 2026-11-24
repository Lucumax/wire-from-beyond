import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';

describe('PaymentCard', () => {
  it('USD 310.00 to ALBERTO DAS ALMAS from the core, no town named', () => {
    const { screen, container } = renderApp();
    expect(screen.getByTestId('card-amount')).toHaveTextContent('USD 310.00');
    expect(screen.getByTestId('card-beneficiary')).toHaveTextContent('ALBERTO DAS ALMAS');
    expect(screen.getByTestId('card-date')).toHaveTextContent('5 Nov 2026');
    expect(screen.getByTestId('card-date').querySelector('time')).toHaveAttribute('datetime', '2026-11-05');
    expect(screen.getByTestId('card-reference')).toHaveTextContent('INVOICE 2026-119');
    expect(screen.getByTestId('card-reason')).toHaveTextContent('Returned: beneficiary address incomplete (made-up example)');
    const card = container.querySelector('article.ledger') as HTMLElement;
    expect(card.textContent).not.toMatch(/porto/i);
  });

  it('stamp lands once', () => {
    const { screen } = renderApp();
    const stamp = screen.getByTestId('stamp');
    expect(stamp).toHaveClass('is-landing');
    expect(stamp).toHaveAttribute('alt', 'Returned');
    expect(stamp.style.opacity).toBe('1');
  });

  it('stamp fades to 0.25 on pass and returns on Not checked', async () => {
    const { screen, user } = renderApp();
    expect(screen.getByTestId('stamp').style.opacity).toBe('1');
    await user.click(screen.getByRole('button', { name: /review address/i }));
    await user.selectOptions(screen.getByTestId('select-country'), 'PT');
    await user.selectOptions(screen.getByTestId('select-town'), 'pt-porto');
    await user.click(screen.getByTestId('confirm'));
    expect(screen.getByTestId('stamp').style.opacity).toBe('0.25');
    await user.click(screen.getByTestId('edit-amount'));
    await user.clear(screen.getByTestId('amount-input'));
    await user.type(screen.getByTestId('amount-input'), '3100.00');
    await user.click(screen.getByTestId('apply-amount'));
    expect(screen.getByTestId('stamp').style.opacity).toBe('1');
  });

  it('no stamp animation with reduced motion', () => {
    const { screen, container } = renderApp({ reducedMotion: true });
    expect(screen.getByTestId('stamp')).not.toHaveClass('is-landing');
    expect(container.querySelector('.app')).not.toHaveClass('motion');
  });
});
