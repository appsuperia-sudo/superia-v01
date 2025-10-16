import { describe, it, expect, beforeEach } from 'vitest';
import { generateFactureHTML, type FactureData } from '../pdfGenerator';
import { COMPANY_INFO, BRAND_COLORS } from '../../constants/company';

describe('pdfGenerator - Électro Services 35', () => {
  let basicFacture: FactureData;

  beforeEach(() => {
    basicFacture = {
      numero: 'FAC23308',
      date_emission: '2024-01-15',
      date_echeance: '2024-02-14',
      client: {
        nom: 'Dupont',
        prenom: 'Jean',
        adresse: '10 Rue de Paris',
        code_postal: '75001',
        ville: 'Paris',
        telephone: '0612345678',
        email: 'jean.dupont@example.com',
      },
      montant_ht: 200.00,
      taux_tva: 20, // Non utilisé (auto-entrepreneur) mais conservé pour compatibilité
      montant_ttc: 200.00, // Montant total (pas de TVA en auto-entrepreneur)
      frais_port: 10,
    };
  });

  describe('generateFactureHTML', () => {
    it('should generate valid HTML document', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html lang="fr">');
      expect(html).toContain('</html>');
      expect(html).toContain('<head>');
      expect(html).toContain('</head>');
      expect(html).toContain('<body>');
      expect(html).toContain('</body>');
    });

    it('should include invoice number in title and content', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain(`<title>Facture ${basicFacture.numero} - ${COMPANY_INFO.name}</title>`);
      expect(html).toContain(basicFacture.numero);
    });

    it('should display Électro Services 35 company name', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain(COMPANY_INFO.name);
      expect(html).toContain('ÉLECTRO SERVICES 35');
    });

    it('should display company owner Johann DANIAUX', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain(COMPANY_INFO.owner);
      expect(html).toContain('Johann DANIAUX');
    });

    it('should include SIRET number', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('SIRET');
      expect(html).toContain(COMPANY_INFO.siret);
    });

    it('should display company contact information', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain(COMPANY_INFO.contact.phone);
      expect(html).toContain(COMPANY_INFO.contact.email);
      expect(html).toContain('06 52 87 67 84');
      expect(html).toContain('electroservices35@gmail.com');
    });

    it('should include client full name', () => {
      const html = generateFactureHTML(basicFacture);

      // Name format is "nom prenom" (Dupont Jean)
      expect(html).toContain('Dupont Jean');
    });

    it('should include complete client address', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('10 Rue de Paris');
      expect(html).toContain('75001');
      expect(html).toContain('Paris');
    });

    it('should include client contact information', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('0612345678');
      expect(html).toContain('jean.dupont@example.com');
    });

    it('should display montant réparation correctly', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('200.00 €');
      expect(html).toContain('Montant réparation');
    });

    it('should display TVA non-applicable notice (Auto-entrepreneur)', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain(COMPANY_INFO.tva.mention);
      expect(html).toContain('TVA non-applicable');
      expect(html).toContain('article 293B du CGI');
      expect(html).toContain('Auto-Entrepreneur');
    });

    it('should NOT display TVA calculation (auto-entrepreneur)', () => {
      const html = generateFactureHTML(basicFacture);

      // Ne doit PAS contenir de lignes TVA dans les totaux
      expect(html).not.toContain('Montant HT');
      expect(html).not.toContain('TOTAL TTC');
    });

    it('should display SOLDE DÛ (total with shipping)', () => {
      const html = generateFactureHTML(basicFacture);

      const solde = basicFacture.montant_ttc + (basicFacture.frais_port || 0);
      expect(html).toContain('SOLDE DÛ');
      expect(html).toContain(`${solde.toFixed(2)} €`); // 210.00 € (200 + 10)
    });

    it('should display frais de port when provided', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('Frais de port');
      expect(html).toContain('10.00 €');
    });

    it('should handle invoice without frais de port', () => {
      const factureNoShipping: FactureData = {
        ...basicFacture,
        frais_port: 0,
      };

      const html = generateFactureHTML(factureNoShipping);

      expect(html).not.toContain('Frais de port');
      expect(html).toContain('SOLDE DÛ');
      expect(html).toContain('200.00 €'); // Only montant_ttc
    });

    it('should include intervention details when provided', () => {
      const factureWithIntervention: FactureData = {
        ...basicFacture,
        intervention: {
          numero: 'INT-2024-050',
          probleme: 'Clignotants ne fonctionnent pas',
          diagnostic: 'Circuit COM2000 défaillant - Réparation effectuée',
          garantie_mois: 24,
        },
      };

      const html = generateFactureHTML(factureWithIntervention);

      expect(html).toContain('INT-2024-050');
      expect(html).toContain('Clignotants ne fonctionnent pas');
      expect(html).toContain('Circuit COM2000 défaillant - Réparation effectuée');
      expect(html).toContain('Détails de la réparation');
      expect(html).toContain('24 mois');
      expect(html).toContain('Garantie');
    });

    it('should NOT include intervention section when not provided', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).not.toContain('Détails de la réparation');
    });

    it('should display articles table when provided', () => {
      const factureWithArticles: FactureData = {
        ...basicFacture,
        articles: [
          {
            designation: 'Réparation COM2000 - Airbag',
            quantite: 1,
            prix_unitaire: 200.00,
            total: 200.00,
          },
          {
            designation: 'Garantie pièces et main d\'œuvre',
            quantite: 1,
            prix_unitaire: 0.00,
            total: 0.00,
          },
        ],
      };

      const html = generateFactureHTML(factureWithArticles);

      expect(html).toContain('DÉSIGNATION');
      expect(html).toContain('QTÉ');
      expect(html).toContain('P.U.');
      expect(html).toContain('TOTAL');
      expect(html).toContain('Réparation COM2000 - Airbag');
      expect(html).toContain('Garantie pièces et main d\'œuvre');
    });

    it('should include notes when provided', () => {
      const factureWithNotes: FactureData = {
        ...basicFacture,
        notes: 'Client fidèle - Remise appliquée sur la main d\'œuvre',
      };

      const html = generateFactureHTML(factureWithNotes);

      expect(html).toContain('Client fidèle - Remise appliquée sur la main d\'œuvre');
      expect(html).toContain('Notes');
    });

    it('should NOT include notes section when not provided', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).not.toContain('>Notes<');
    });

    it('should show payment received status when date_paiement is provided', () => {
      const facturePaid: FactureData = {
        ...basicFacture,
        date_paiement: '2024-01-20',
        mode_paiement: 'Virement bancaire',
      };

      const html = generateFactureHTML(facturePaid);

      expect(html).toContain('Paiement reçu');
      expect(html).toContain('Virement bancaire');
      // Check for green background style
      expect(html).toContain('#d1fae5');
      expect(html).toContain('#10b981');
    });

    it('should show payment pending status when date_paiement is NOT provided', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('Paiement attendu');
      expect(html).toContain('Virement bancaire, Chèque, Espèces');
      // Check for yellow/orange background style
      expect(html).toContain('#fef3c7');
      expect(html).toContain('#f59e0b');
    });

    it('should format dates correctly for French locale', () => {
      const html = generateFactureHTML(basicFacture);

      // Dates should be formatted as DD/MM/YYYY
      expect(html).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it('should include warranty information in footer', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('Garantie pièces et main d\'œuvre');
    });

    it('should include payment delay in footer', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('Délai de paiement : 30 jours');
    });

    it('should use brand colors (cyan/dark blue)', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain(BRAND_COLORS.primary); // #00D9FF
      expect(html).toContain(BRAND_COLORS.secondary); // #001829
    });

    it('should handle client without optional address fields', () => {
      const minimalClient: FactureData = {
        ...basicFacture,
        client: {
          nom: 'Martin',
          prenom: 'Marie',
          telephone: '0698765432',
        },
      };

      const html = generateFactureHTML(minimalClient);

      // Name format is "nom prenom" (Martin Marie)
      expect(html).toContain('Martin Marie');
      expect(html).toContain('0698765432');
      // Should not crash and should handle missing fields gracefully
      expect(html).toBeDefined();
      expect(html.length).toBeGreaterThan(100);
    });

    it('should handle decimal amounts correctly', () => {
      const fractionalAmounts: FactureData = {
        ...basicFacture,
        montant_ht: 123.45,
        montant_ttc: 123.45, // Pas de TVA en auto-entrepreneur
        frais_port: 10.50,
      };

      const html = generateFactureHTML(fractionalAmounts);

      expect(html).toContain('123.45 €');
      expect(html).toContain('10.50 €');
      const solde = 123.45 + 10.50;
      expect(html).toContain(`${solde.toFixed(2)} €`);
    });

    it('should include CSS styles for printing', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('@page');
      expect(html).toContain('size: A4');
      expect(html).toContain('<style>');
      expect(html).toContain('</style>');
    });

    it('should reference circuit background image', () => {
      const html = generateFactureHTML(basicFacture);

      expect(html).toContain('/assets/circuit-background.png');
    });

    it('should handle complete invoice with all optional fields', () => {
      const completeFacture: FactureData = {
        numero: 'FAC23999',
        date_emission: '2024-06-01',
        date_echeance: '2024-07-01',
        client: {
          nom: 'Leroy',
          prenom: 'Sophie',
          adresse: '25 Avenue des Champs',
          code_postal: '69000',
          ville: 'Lyon',
          telephone: '0755443322',
          email: 'sophie.leroy@example.com',
        },
        intervention: {
          numero: 'INT-2024-200',
          probleme: 'ESP défaillant + Airbag témoin allumé',
          diagnostic: 'Circuit COM2000 complexe - Remplacement module + tests',
          garantie_mois: 24,
        },
        articles: [
          {
            designation: 'Réparation COM2000 - ESP + Airbag',
            quantite: 1,
            prix_unitaire: 270.00,
            total: 270.00,
          },
        ],
        montant_ht: 270.00,
        taux_tva: 20,
        montant_ttc: 270.00, // Pas de TVA en auto-entrepreneur
        frais_port: 10,
        mode_paiement: 'Carte bancaire',
        date_paiement: '2024-06-05',
        notes: 'Intervention d\'urgence - Client VIP',
      };

      const html = generateFactureHTML(completeFacture);

      // Verify all fields are present
      expect(html).toContain('FAC23999');
      // Name format is "nom prenom" (Leroy Sophie)
      expect(html).toContain('Leroy Sophie');
      expect(html).toContain('Lyon');
      expect(html).toContain('INT-2024-200');
      expect(html).toContain('ESP défaillant');
      expect(html).toContain('270.00 €');
      expect(html).toContain('Carte bancaire');
      expect(html).toContain('Paiement reçu');
      expect(html).toContain('Intervention d\'urgence');
      expect(html).toContain('Réparation COM2000 - ESP + Airbag');
    });

    it('should handle invoice number with special characters', () => {
      const specialFacture: FactureData = {
        ...basicFacture,
        numero: 'FACT_2024/01-001',
      };

      const html = generateFactureHTML(specialFacture);

      expect(html).toContain('FACT_2024/01-001');
    });

    it('should generate different HTML for different invoices', () => {
      const facture1 = generateFactureHTML(basicFacture);

      const facture2HTML = generateFactureHTML({
        ...basicFacture,
        numero: 'FAC23309',
        montant_ttc: 300.00,
      });

      expect(facture1).not.toBe(facture2HTML);
      expect(facture1).toContain('FAC23308');
      expect(facture2HTML).toContain('FAC23309');
      expect(facture2HTML).toContain('300.00 €');
    });
  });
});
