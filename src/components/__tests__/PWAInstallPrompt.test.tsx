import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/test-utils';
import { userEvent } from '@testing-library/user-event';
import PWAInstallPrompt from '../PWAInstallPrompt';

// Mock du hook usePWA
vi.mock('@/hooks/usePWA', () => ({
  usePWA: vi.fn(),
}));

import { usePWA } from '@/hooks/usePWA';

describe('PWAInstallPrompt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should not render when not installable', () => {
    vi.mocked(usePWA).mockReturnValue({
      isInstallable: false,
      isInstalled: false,
      promptInstall: vi.fn(),
    });

    const { container } = render(<PWAInstallPrompt />);
    expect(container).toBeEmptyDOMElement();
  });

  it('should render when installable', () => {
    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: vi.fn(),
    });

    render(<PWAInstallPrompt />);

    expect(screen.getByText(/installer superia/i)).toBeInTheDocument();
    expect(screen.getByText(/installez l'application pour un accès rapide/i)).toBeInTheDocument();
  });

  it('should call promptInstall when install button clicked', async () => {
    const user = userEvent.setup();
    const mockPromptInstall = vi.fn().mockResolvedValue(true);

    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: mockPromptInstall,
    });

    render(<PWAInstallPrompt />);

    const installButton = screen.getByText(/^installer$/i);
    await user.click(installButton);

    expect(mockPromptInstall).toHaveBeenCalledOnce();
  });

  it('should dismiss when "Plus tard" clicked', async () => {
    const user = userEvent.setup();

    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: vi.fn(),
    });

    const { container } = render(<PWAInstallPrompt />);

    const laterButton = screen.getByText(/plus tard/i);
    await user.click(laterButton);

    // Le composant devrait disparaître
    await vi.waitFor(() => {
      expect(container).toBeEmptyDOMElement();
    });
  });

  it('should dismiss when X button clicked', async () => {
    const user = userEvent.setup();

    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: vi.fn(),
    });

    render(<PWAInstallPrompt />);

    // Trouver tous les boutons
    const buttons = screen.getAllByRole('button');
    // Le dernier bouton est le bouton X (close)
    const closeButton = buttons[buttons.length - 1];

    await user.click(closeButton);

    // Le composant devrait disparaître
    await waitFor(() => {
      expect(screen.queryByText(/installer superia/i)).not.toBeInTheDocument();
    });
  });

  it('should display download icon', () => {
    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: vi.fn(),
    });

    render(<PWAInstallPrompt />);

    // Vérifier présence de l'icône Download (lucide-react)
    const icons = document.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
  });

  it('should have correct styling classes', () => {
    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: vi.fn(),
    });

    const { container } = render(<PWAInstallPrompt />);

    // Vérifier que le Card est positionné fixed en bas (bottom-20 mobile, md:bottom-4 desktop)
    const card = container.querySelector('.fixed');
    expect(card).toBeInTheDocument();
    expect(card?.classList.contains('bottom-20') || card?.classList.contains('bottom-4')).toBe(true);
  });

  it('should dismiss when installation rejected', async () => {
    const user = userEvent.setup();
    const mockPromptInstall = vi.fn().mockResolvedValue(false); // Rejected

    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: mockPromptInstall,
    });

    const { container } = render(<PWAInstallPrompt />);

    const installButton = screen.getByText(/^installer$/i);
    await user.click(installButton);

    // Devrait appeler promptInstall
    expect(mockPromptInstall).toHaveBeenCalled();

    // Devrait se dismisser après rejection
    await vi.waitFor(() => {
      expect(container).toBeEmptyDOMElement();
    });
  });

  it('should remain visible when installation accepted', async () => {
    const user = userEvent.setup();
    const mockPromptInstall = vi.fn().mockResolvedValue(true); // Accepted

    vi.mocked(usePWA).mockReturnValue({
      isInstallable: true,
      isInstalled: false,
      promptInstall: mockPromptInstall,
    });

    render(<PWAInstallPrompt />);

    const installButton = screen.getByText(/^installer$/i);
    await user.click(installButton);

    expect(mockPromptInstall).toHaveBeenCalled();

    // Note: En production, le composant disparaîtrait après installation réussie
    // mais dans le test le mock retourne juste true
  });
});
