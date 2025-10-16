import { describe, it, expect } from 'vitest';
import {
  calculerTarifIntervention,
  genererDescriptionTarif,
  calculerCoutPieces,
  calculerMainOeuvre,
} from '../tarifCalculator';

describe('tarifCalculator', () => {
  describe('calculerTarifIntervention', () => {
    it('should calculate simple repair for old vehicle (before 2013)', () => {
      const result = calculerTarifIntervention({
        anneeVehicule: 2010,
        typeProbleme: 'clignotants ne fonctionnent pas',
        avecIntervention: false,
        avecEnvoi: false,
      });

      expect(result.typeReparation).toBe('SIMPLE');
      expect(result.estComplexe).toBe(false);
      expect(result.categorieVehicule).toBe('AVANT_2013');
      expect(result.tarifBase).toBeGreaterThan(0);
    });

    it('should calculate simple repair for new vehicle (after 2012)', () => {
      const result = calculerTarifIntervention({
        anneeVehicule: 2020,
        typeProbleme: 'clignotants ne fonctionnent pas',
        avecIntervention: false,
        avecEnvoi: false,
      });

      expect(result.typeReparation).toBe('SIMPLE');
      expect(result.estComplexe).toBe(false);
      expect(result.categorieVehicule).toBe('APRES_2012');
      expect(result.tarifBase).toBeGreaterThan(0);
    });

    it('should detect complex repair - airbag', () => {
      const result = calculerTarifIntervention({
        anneeVehicule: 2015,
        typeProbleme: 'problème airbag',
        avecIntervention: false,
        avecEnvoi: false,
      });

      expect(result.typeReparation).toBe('COMPLEXE');
      expect(result.estComplexe).toBe(true);
    });

    it('should detect complex repair - ESP', () => {
      const result = calculerTarifIntervention({
        anneeVehicule: 2015,
        typeProbleme: 'ESP défaillant',
        avecIntervention: false,
        avecEnvoi: false,
      });

      expect(result.typeReparation).toBe('COMPLEXE');
      expect(result.estComplexe).toBe(true);
    });

    it('should add intervention cost when requested', () => {
      const withoutIntervention = calculerTarifIntervention({
        anneeVehicule: 2015,
        typeProbleme: 'clignotants',
        avecIntervention: false,
        avecEnvoi: false,
      });

      const withIntervention = calculerTarifIntervention({
        anneeVehicule: 2015,
        typeProbleme: 'clignotants',
        avecIntervention: true,
        avecEnvoi: false,
      });

      expect(withIntervention.coutIntervention).toBeGreaterThan(0);
      expect(withIntervention.total).toBeGreaterThan(withoutIntervention.total);
    });

    it('should add envoi cost when requested', () => {
      const withoutEnvoi = calculerTarifIntervention({
        anneeVehicule: 2015,
        typeProbleme: 'clignotants',
        avecIntervention: false,
        avecEnvoi: false,
      });

      const withEnvoi = calculerTarifIntervention({
        anneeVehicule: 2015,
        typeProbleme: 'clignotants',
        avecIntervention: false,
        avecEnvoi: true,
      });

      expect(withEnvoi.coutEnvoi).toBeGreaterThan(0);
      expect(withEnvoi.total).toBeGreaterThan(withoutEnvoi.total);
    });
  });

  describe('genererDescriptionTarif', () => {
    it('should generate description for simple repair without options', () => {
      const calcul = calculerTarifIntervention({
        anneeVehicule: 2010,
        typeProbleme: 'clignotants',
        avecIntervention: false,
        avecEnvoi: false,
      });

      const description = genererDescriptionTarif(calcul);

      expect(description).toContain('simple');
      expect(description).toContain('avant 2013');
      expect(description).toContain(calcul.tarifBase.toString());
    });

    it('should generate description with intervention', () => {
      const calcul = calculerTarifIntervention({
        anneeVehicule: 2020,
        typeProbleme: 'airbag',
        avecIntervention: true,
        avecEnvoi: false,
      });

      const description = genererDescriptionTarif(calcul);

      expect(description).toContain('complexe');
      expect(description).toContain('Intervention sur véhicule');
    });
  });

  describe('calculerCoutPieces', () => {
    it('should calculate total cost for empty array', () => {
      const result = calculerCoutPieces([]);
      expect(result).toBe(0);
    });

    it('should calculate total cost for single piece', () => {
      const pieces = [{ prix_unitaire: 50, quantite: 2 }];
      const result = calculerCoutPieces(pieces);
      expect(result).toBe(100);
    });

    it('should calculate total cost for multiple pieces', () => {
      const pieces = [
        { prix_unitaire: 50, quantite: 2 },
        { prix_unitaire: 30, quantite: 1 },
        { prix_unitaire: 20, quantite: 3 },
      ];
      const result = calculerCoutPieces(pieces);
      expect(result).toBe(190);
    });
  });

  describe('calculerMainOeuvre', () => {
    it('should calculate labor cost with default rate', () => {
      const result = calculerMainOeuvre(2);
      expect(result).toBe(120);
    });

    it('should calculate labor cost with custom rate', () => {
      const result = calculerMainOeuvre(2, 80);
      expect(result).toBe(160);
    });

    it('should handle fractional hours', () => {
      const result = calculerMainOeuvre(0.5, 60);
      expect(result).toBe(30);
    });
  });
});
