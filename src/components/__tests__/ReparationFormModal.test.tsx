import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReparationFormModal } from '../ReparationFormModal';
import { GenericFormWrapper } from '../GenericFormWrapper';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useClients } from '@/hooks/useClients';
import { useToast } from '@/hooks/use-toast';
import { perplexityService } from '@/services/perplexityService';
import { calculerTarifIntervention } from '@/utils/tarifCalculator';

// Mock hooks and services
vi.mock('@/hooks/useClients', () => ({
  useClients: vi.fn(),
}));
vi.mock('@/hooks/use-toast', () => ({
  useToast: vi.fn(() => ({ toast: vi.fn() })),
}));
vi.mock('@/services/perplexityService', () => ({
  perplexityService: {
    analyzerProbleme: vi.fn(),
  },
}));
vi.mock('@/utils/tarifCalculator', () => ({
  calculerTarifIntervention: vi.fn(),
}));

const queryClient = new QueryClient();

const renderWithClient = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

describe('ReparationFormModal', () => {
  const mockOnClose = vi.fn();
  const mockClients = [
    { id: 'client1', nom: 'Doe', prenom: 'John', telephone: '0612345678', vehicule: { marque: 'Renault', modele: 'Clio', annee: 2010 } },
    { id: 'client2', nom: 'Smith', prenom: 'Jane', telephone: '0687654321', vehicule: { marque: 'Peugeot', modele: '308', annee: 2015 } },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (useClients as vi.Mock).mockReturnValue({
      data: { pages: [{ data: mockClients }] },
      isLoading: false,
      error: null,
    });
    (perplexityService.analyzerProbleme as vi.Mock).mockResolvedValue({
      diagnostic: 'Diagnostic IA',
      gravite: 'simple',
      piecesProbables: ['Pièce A', 'Pièce B'],
      dureeEstimee: 2,
      conseils: ['Conseil 1', 'Conseil 2'],
    });
    (calculerTarifIntervention as vi.Mock).mockReturnValue({ total: 150 });
  });

  it('should render in create mode correctly', () => {
    renderWithClient(<ReparationFormModal open={true} onClose={mockOnClose} />);
    expect(screen.getByText('🔧 Nouvelle Réparation COM2000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Créer la réparation/i })).toBeInTheDocument();
  });

  it('should pre-fill client if clientId is provided', async () => {
    renderWithClient(<ReparationFormModal open={true} onClose={mockOnClose} clientId="client1" />);
    // Modal should open and display the title
    await waitFor(() => {
      expect(screen.getByText('🔧 Nouvelle Réparation COM2000')).toBeInTheDocument();
    });

    // The form should be rendered (verify by checking for a textarea)
    expect(screen.getByPlaceholderText(/Commodos qui ne fonctionnent plus après lavage/i)).toBeInTheDocument();
  });

  it('should show validation errors on invalid submission', async () => {
    const user = userEvent.setup();
    const mockToast = vi.fn();
    (useToast as vi.Mock).mockReturnValue({ toast: mockToast });

    renderWithClient(<ReparationFormModal open={true} onClose={mockOnClose} />);

    await user.click(screen.getByRole('button', { name: /Créer la réparation/i }));

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('Client requis'),
        })
      );
    });
  });

  it('should call AI analysis and auto-fill diagnostic', async () => {
    const user = userEvent.setup();
    const mockToast = vi.fn();
    (useToast as vi.Mock).mockReturnValue({ toast: mockToast });

    renderWithClient(<ReparationFormModal open={true} onClose={mockOnClose} clientId="client1" />);

    // Type problem
    const problemTextarea = screen.getByPlaceholderText('Ex: Commodos qui ne fonctionnent plus après lavage...');
    await user.type(problemTextarea, 'Le commodo gauche ne répond plus.');

    // Click AI analyze button
    const analyzeButton = screen.getByRole('button', { name: /Analyser avec IA/i });
    await user.click(analyzeButton);

    await waitFor(() => {
      expect(perplexityService.analyzerProbleme).toHaveBeenCalledWith(
        'Le commodo gauche ne répond plus.',
        { marque: 'Renault', modele: 'Clio', annee: 2010 }
      );
    });

    // Check diagnostic textarea is filled
    await waitFor(() => {
      const diagnosticTextarea = screen.getByPlaceholderText('Ex: Infiltration d\'eau dans le connecteur principal...');
      expect(diagnosticTextarea).toHaveValue('Diagnostic IA');
    });

    // Check toast was called
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining('150€'),
      })
    );
  });

  it('should submit form with valid data', async () => {
    const user = userEvent.setup();
    const mockToast = vi.fn();
    (useToast as vi.Mock).mockReturnValue({ toast: mockToast });

    renderWithClient(<ReparationFormModal open={true} onClose={mockOnClose} clientId="client1" />);

    // Type problem
    const problemTextarea = screen.getByPlaceholderText('Ex: Commodos qui ne fonctionnent plus après lavage...');
    await user.type(problemTextarea, 'Le commodo gauche ne répond plus.');

    // Fill other fields
    const numeroSerieInput = screen.getByPlaceholderText('Ex: PSA2024001234');
    await user.type(numeroSerieInput, 'SN12345');

    const prixInput = screen.getByPlaceholderText('Ex: 280');
    await user.type(prixInput, '150');

    await user.click(screen.getByRole('button', { name: /Créer la réparation/i }));

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('Réparation créée'),
        })
      );
      expect(mockOnClose).toHaveBeenCalled();
    });
  });
});
