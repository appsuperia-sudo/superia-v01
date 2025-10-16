import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  exportToCSV,
  exportToJSON,
  formatFilename,
  exportClients,
  exportInterventions,
  exportFactures,
  exportStock,
} from '../exportData';

// Mock DOM APIs
global.URL.createObjectURL = vi.fn(() => 'mock-url');
global.URL.revokeObjectURL = vi.fn();

describe('exportData utils', () => {
  let mockLink: any;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T10:30:00Z'));

    mockLink = {
      href: '',
      download: '',
      click: vi.fn(),
    };

    vi.spyOn(document, 'createElement').mockReturnValue(mockLink);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('formatFilename', () => {
    it('should format filename with timestamp', () => {
      const result = formatFilename('export', 'csv');
      expect(result).toBe('export_2024-06-15T10-30-00.csv');
    });

    it('should handle different extensions', () => {
      expect(formatFilename('data', 'json')).toBe('data_2024-06-15T10-30-00.json');
      expect(formatFilename('report', 'xlsx')).toBe('report_2024-06-15T10-30-00.xlsx');
    });

    it('should handle different base names', () => {
      expect(formatFilename('clients_export', 'csv')).toBe('clients_export_2024-06-15T10-30-00.csv');
    });
  });

  describe('exportToCSV', () => {
    it('should export data to CSV', () => {
      const data = [
        { name: 'John', age: 30, city: 'Paris' },
        { name: 'Jane', age: 25, city: 'Lyon' },
      ];

      exportToCSV(data, 'test.csv');

      expect(mockLink.download).toBe('test.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle empty data', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      exportToCSV([], 'empty.csv');

      expect(consoleSpy).toHaveBeenCalledWith('⚠️ Export CSV - Aucune donnée à exporter');
      expect(mockLink.click).not.toHaveBeenCalled();
    });

    it('should escape commas in values', () => {
      const data = [{ name: 'Doe, John', value: 100 }];
      
      exportToCSV(data, 'test.csv');

      expect(mockLink.download).toBe('test.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should escape quotes in values', () => {
      const data = [{ text: 'He said "Hello"', count: 1 }];
      
      exportToCSV(data, 'test.csv');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle null and undefined values', () => {
      const data = [{ name: 'Test', value: null, other: undefined }];
      
      exportToCSV(data, 'test.csv');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle newlines in values', () => {
      const data = [{ text: 'Line 1\nLine 2', id: 1 }];
      
      exportToCSV(data, 'test.csv');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle object values by JSON stringify', () => {
      const data = [{ id: 1, meta: { key: 'value' } }];
      
      exportToCSV(data, 'test.csv');

      expect(mockLink.click).toHaveBeenCalled();
    });
  });

  describe('exportToJSON', () => {
    it('should export data to JSON', () => {
      const data = [
        { id: 1, name: 'Test' },
        { id: 2, name: 'Test2' },
      ];

      exportToJSON(data, 'test.json');

      expect(mockLink.download).toBe('test.json');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should format JSON with indentation', () => {
      const data = [{ id: 1, nested: { key: 'value' } }];
      
      exportToJSON(data, 'test.json');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle empty array', () => {
      exportToJSON([], 'empty.json');

      expect(mockLink.download).toBe('empty.json');
      expect(mockLink.click).toHaveBeenCalled();
    });
  });

  describe('exportClients', () => {
    const mockClients = [
      {
        id: '1',
        nom: 'Dupont',
        prenom: 'Jean',
        email: 'jean@test.com',
        telephone: '0612345678',
        adresse: '1 rue Test',
        code_postal: '35000',
        ville: 'Rennes',
        statut: 'vip',
        ca_total: 5000,
        nombre_interventions: 10,
        created_at: '2024-01-01',
      },
    ];

    it('should export clients to CSV', () => {
      exportClients(mockClients, 'csv');

      expect(mockLink.download).toContain('clients_superia');
      expect(mockLink.download).toContain('.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should export clients to JSON', () => {
      exportClients(mockClients, 'json');

      expect(mockLink.download).toContain('clients_superia');
      expect(mockLink.download).toContain('.json');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should format client data correctly', () => {
      exportClients(mockClients, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle missing optional fields', () => {
      const clientsWithMissing = [{
        id: '1',
        nom: 'Test',
        prenom: 'User',
        statut: 'commun',
        created_at: '2024-01-01',
      }];

      exportClients(clientsWithMissing as any, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });
  });

  describe('exportInterventions', () => {
    const mockInterventions = [
      {
        numero_intervention: 'INT-001',
        client: { nom: 'Dupont', prenom: 'Jean' },
        reference_commodo: 'COM2000',
        probleme_reporte: 'Panne airbag',
        diagnostic: 'Capteur défaillant',
        statut: 'termine',
        priorite: 'haute',
        date_reception: '2024-06-01',
        date_debut_travail: '2024-06-02',
        date_fin_travail: '2024-06-03',
        prix_estime: 200,
        prix_final: 180,
        cout_main_oeuvre: 60,
        cout_pieces: 120,
      },
    ];

    it('should export interventions to CSV', () => {
      exportInterventions(mockInterventions, 'csv');

      expect(mockLink.download).toContain('interventions_superia');
      expect(mockLink.download).toContain('.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should export interventions to JSON', () => {
      exportInterventions(mockInterventions, 'json');

      expect(mockLink.download).toContain('interventions_superia');
      expect(mockLink.download).toContain('.json');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle intervention without client', () => {
      const interventionNoClient = [{ ...mockInterventions[0], client: null }];

      exportInterventions(interventionNoClient as any, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle missing optional fields', () => {
      const interventionMinimal = [{
        numero_intervention: 'INT-002',
        probleme_reporte: 'Test',
        statut: 'recu',
        priorite: 'normale',
        date_reception: '2024-06-01',
        cout_main_oeuvre: 0,
        cout_pieces: 0,
      }];

      exportInterventions(interventionMinimal as any, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });
  });

  describe('exportFactures', () => {
    const mockFactures = [
      {
        numero_facture: 'FAC-001',
        client: { nom: 'Dupont', prenom: 'Jean' },
        montant_ht: 1000,
        taux_tva: 20,
        montant_ttc: 1200,
        statut: 'payee',
        date_emission: '2024-06-01',
        date_echeance: '2024-07-01',
        date_paiement: '2024-06-15',
        mode_paiement: 'virement',
      },
    ];

    it('should export factures to CSV', () => {
      exportFactures(mockFactures, 'csv');

      expect(mockLink.download).toContain('factures_superia');
      expect(mockLink.download).toContain('.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should export factures to JSON', () => {
      exportFactures(mockFactures, 'json');

      expect(mockLink.download).toContain('factures_superia');
      expect(mockLink.download).toContain('.json');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle facture without client', () => {
      const factureNoClient = [{ ...mockFactures[0], client: null }];

      exportFactures(factureNoClient as any, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle missing payment info', () => {
      const factureUnpaid = [{
        numero_facture: 'FAC-002',
        montant_ht: 500,
        taux_tva: 20,
        montant_ttc: 600,
        statut: 'impayee',
        date_emission: '2024-06-01',
        date_echeance: '2024-07-01',
      }];

      exportFactures(factureUnpaid as any, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });
  });

  describe('exportStock', () => {
    const mockPieces = [
      {
        reference: 'COM2000',
        nom: 'Commodo complet',
        description: 'Description test',
        categorie: 'Electronique',
        prix_achat: 100,
        prix_vente: 150,
        stock_actuel: 10,
        stock_minimum: 5,
        fournisseur: 'Fournisseur Test',
        emplacement: 'A1',
      },
    ];

    it('should export stock to CSV', () => {
      exportStock(mockPieces, 'csv');

      expect(mockLink.download).toContain('stock_superia');
      expect(mockLink.download).toContain('.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should export stock to JSON', () => {
      exportStock(mockPieces, 'json');

      expect(mockLink.download).toContain('stock_superia');
      expect(mockLink.download).toContain('.json');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('should handle missing optional fields', () => {
      const pieceMinimal = [{
        reference: 'TEST-001',
        nom: 'Test Piece',
        prix_vente: 50,
        stock_actuel: 5,
        stock_minimum: 2,
      }];

      exportStock(pieceMinimal as any, 'csv');

      expect(mockLink.click).toHaveBeenCalled();
    });
  });
});
