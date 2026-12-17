import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import MobileQuickAdd from '../src/components/MobileQuickAdd.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function setInputValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('MobileQuickAdd', () => {
  let container;
  let root;

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function render(onAddPlayer) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(<MobileQuickAdd onAddPlayer={onAddPlayer} />);
    });
    return {
      input: container.querySelector('[data-testid="mobile-add-input"]'),
      form: container.querySelector('[data-testid="mobile-quick-add"]'),
      toggle: container.querySelector('[data-testid="mobile-gk-toggle"]'),
    };
  }

  const submit = async (form) => {
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
  };

  it('envia o nome, limpa o campo e mantém o foco', async () => {
    const onAdd = vi.fn();
    const { input, form } = render(onAdd);
    await act(async () => {
      setInputValue(input, '  Ana ');
    });
    await submit(form);
    expect(onAdd).toHaveBeenCalledWith('Ana', { goalkeeperOnly: false });
    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);
  });

  it('não chama o handler com nome vazio', async () => {
    const onAdd = vi.fn();
    const { input, form } = render(onAdd);
    await act(async () => {
      setInputValue(input, '   ');
    });
    await submit(form);
    expect(onAdd).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
  });

  it('o toggle Gol marca só goleiro e volta ao normal depois do envio', async () => {
    const onAdd = vi.fn();
    const { input, form, toggle } = render(onAdd);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      toggle.click();
    });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    await act(async () => {
      setInputValue(input, 'Gil');
    });
    await submit(form);
    expect(onAdd).toHaveBeenCalledWith('Gil', { goalkeeperOnly: true });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });
});
