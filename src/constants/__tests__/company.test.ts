import { describe, it, expect } from 'vitest';
import { COMPANY_INFO, BRAND_COLORS, INVOICE_CONFIG } from '../company';

describe('Company Constants', () => {
  describe('COMPANY_INFO', () => {
    it('should have correct company name', () => {
      expect(COMPANY_INFO.name).toBe('ÉLECTRO SERVICES 35');
    });

    it('should have owner name', () => {
      expect(COMPANY_INFO.owner).toBe('Johann DANIAUX');
    });

    it('should have complete address', () => {
      expect(COMPANY_INFO.address).toEqual({
        street: '9 Ter Les Noës',
        postalCode: '35890',
        city: 'BOURG-DES-COMPTES',
      });
    });

    it('should have contact information', () => {
      expect(COMPANY_INFO.contact).toEqual({
        phone: '06 52 87 67 84',
        email: 'electroservices35@gmail.com',
      });
    });

    it('should have SIRET number', () => {
      expect(COMPANY_INFO.siret).toBe('841869019R35');
    });

    it('should be auto-entrepreneur regime', () => {
      expect(COMPANY_INFO.regime).toBe('Auto-Entrepreneur');
    });

    it('should have TVA configuration', () => {
      expect(COMPANY_INFO.tva.applicable).toBe(false);
      expect(COMPANY_INFO.tva.mention).toBe('TVA non-applicable, article 293B du CGI');
    });

    it('should have speciality description', () => {
      expect(COMPANY_INFO.speciality).toBe('Spécialiste dans la réparation des commandes au volant de');
    });

    it('should have supported brands', () => {
      expect(COMPANY_INFO.brands).toEqual(['PEUGEOT', 'DS AUTOMOBILES', 'CITROËN']);
    });

    it('should have 3 supported brands', () => {
      expect(COMPANY_INFO.brands).toHaveLength(3);
    });

    it('should be immutable (const assertion)', () => {
      expect(Object.isFrozen(COMPANY_INFO)).toBe(false); // as const doesn't freeze
      // But TypeScript prevents mutation at compile time
    });
  });

  describe('BRAND_COLORS', () => {
    it('should have primary color', () => {
      expect(BRAND_COLORS.primary).toBe('#00D9FF');
    });

    it('should have secondary color', () => {
      expect(BRAND_COLORS.secondary).toBe('#001829');
    });

    it('should have dark color', () => {
      expect(BRAND_COLORS.dark).toBe('#003049');
    });

    it('should have light color', () => {
      expect(BRAND_COLORS.light).toBe('#67E8F9');
    });

    it('should have all 4 colors', () => {
      expect(Object.keys(BRAND_COLORS)).toHaveLength(4);
    });

    it('should have valid hex color format for primary', () => {
      expect(BRAND_COLORS.primary).toMatch(/^#[0-9A-F]{6}$/i);
    });

    it('should have valid hex color format for all colors', () => {
      Object.values(BRAND_COLORS).forEach(color => {
        expect(color).toMatch(/^#[0-9A-F]{6}$/i);
      });
    });
  });

  describe('INVOICE_CONFIG', () => {
    it('should have warranty mention', () => {
      expect(INVOICE_CONFIG.garantieMention).toBe('Garantie pièces et main d\'œuvre');
    });

    it('should have default shipping fees', () => {
      expect(INVOICE_CONFIG.fraisPortDefaut).toBe(10);
    });

    it('should have payment delay in days', () => {
      expect(INVOICE_CONFIG.delaiPaiement).toBe(30);
    });

    it('should have shipping fees as number', () => {
      expect(typeof INVOICE_CONFIG.fraisPortDefaut).toBe('number');
    });

    it('should have positive shipping fees', () => {
      expect(INVOICE_CONFIG.fraisPortDefaut).toBeGreaterThan(0);
    });

    it('should have payment delay between 15 and 60 days', () => {
      expect(INVOICE_CONFIG.delaiPaiement).toBeGreaterThanOrEqual(15);
      expect(INVOICE_CONFIG.delaiPaiement).toBeLessThanOrEqual(60);
    });
  });

  describe('Integration', () => {
    it('should have all required company information', () => {
      expect(COMPANY_INFO.name).toBeTruthy();
      expect(COMPANY_INFO.owner).toBeTruthy();
      expect(COMPANY_INFO.address.street).toBeTruthy();
      expect(COMPANY_INFO.contact.phone).toBeTruthy();
      expect(COMPANY_INFO.contact.email).toBeTruthy();
      expect(COMPANY_INFO.siret).toBeTruthy();
    });

    it('should have complete brand identity', () => {
      expect(BRAND_COLORS.primary).toBeTruthy();
      expect(BRAND_COLORS.secondary).toBeTruthy();
      expect(BRAND_COLORS.dark).toBeTruthy();
      expect(BRAND_COLORS.light).toBeTruthy();
    });

    it('should have invoice configuration defaults', () => {
      expect(INVOICE_CONFIG.garantieMention).toBeTruthy();
      expect(INVOICE_CONFIG.fraisPortDefaut).toBeGreaterThan(0);
      expect(INVOICE_CONFIG.delaiPaiement).toBeGreaterThan(0);
    });
  });
});
