import { describe, it, expect } from 'vitest';
import {
  OPTIONS_SERVICE,
  SEUIL_ANNEE_VEHICULE,
  TARIFS_REPARATION,
  GARANTIES,
  TYPES_PANNE,
  calculerTarif,
  EXEMPLES_TARIFS,
} from '../tarifs';

describe('Tarifs Constants', () => {
  describe('OPTIONS_SERVICE', () => {
    it('should have INTERVENTION_VEHICULE option', () => {
      expect(OPTIONS_SERVICE.INTERVENTION_VEHICULE.prix).toBe(50);
      expect(OPTIONS_SERVICE.INTERVENTION_VEHICULE.duree).toBe(15); // 15min confirmé
    });

    it('should have ENVOI_POSTAL option', () => {
      expect(OPTIONS_SERVICE.ENVOI_POSTAL.prix).toBe(10);
      expect(OPTIONS_SERVICE.ENVOI_POSTAL.duree).toBe(60); // 1h confirmé
    });
  });

  describe('SEUIL_ANNEE_VEHICULE', () => {
    it('should be 2012', () => {
      expect(SEUIL_ANNEE_VEHICULE).toBe(2012);
    });
  });

  describe('TARIFS_REPARATION', () => {
    it('should have AVANT_2013 simple tarif', () => {
      expect(TARIFS_REPARATION.AVANT_2013.SIMPLE.prix).toBe(170);
    });

    it('should have AVANT_2013 complexe tarif', () => {
      expect(TARIFS_REPARATION.AVANT_2013.COMPLEXE.prix).toBe(210);
    });

    it('should have APRES_2012 simple tarif', () => {
      expect(TARIFS_REPARATION.APRES_2012.SIMPLE.prix).toBe(220); // Tarif confirmé après 2012
    });

    it('should have APRES_2012 complexe tarif', () => {
      expect(TARIFS_REPARATION.APRES_2012.COMPLEXE.prix).toBe(260); // Tarif confirmé après 2012
    });

    it('should have higher tarifs for APRES_2012', () => {
      // Les tarifs après 2012 sont plus élevés
      expect(TARIFS_REPARATION.APRES_2012.SIMPLE.prix).toBeGreaterThan(TARIFS_REPARATION.AVANT_2013.SIMPLE.prix);
    });
  });

  describe('GARANTIES', () => {
    it('should have intervention SUPERIA guarantees', () => {
      expect(GARANTIES.INTERVENTION_SUPERIA.AVANT_2013).toBe(24);
      expect(GARANTIES.INTERVENTION_SUPERIA.APRES_2012).toBe(12);
    });

    it('should have client intervention guarantee', () => {
      expect(GARANTIES.CLIENT_INTERVENTION).toBe(6);
    });
  });

  describe('TYPES_PANNE', () => {
    it('should have SIMPLE type', () => {
      expect(TYPES_PANNE.SIMPLE.code).toBe('SIMPLE');
      expect(TYPES_PANNE.SIMPLE.exemples).toContain('Clignotants');
    });

    it('should have COMPLEXE type', () => {
      expect(TYPES_PANNE.COMPLEXE.code).toBe('COMPLEXE');
      expect(TYPES_PANNE.COMPLEXE.exemples).toContain('Airbag défaillant');
    });
  });

  describe('calculerTarif', () => {
    it('should calculate tarif for AVANT_2013 SIMPLE', () => {
      const result = calculerTarif({
        anneeVehicule: 2010,
        typeReparation: 'SIMPLE',
        avecInterventionVehicule: false,
        avecEnvoiPostal: false,
      });

      expect(result.categorieVehicule).toBe('AVANT_2013');
      expect(result.tarifBase).toBe(170);
      expect(result.total).toBe(170);
      expect(result.garantieMois).toBe(6);
    });

    it('should calculate tarif for APRES_2012 COMPLEXE', () => {
      const result = calculerTarif({
        anneeVehicule: 2015,
        typeReparation: 'COMPLEXE',
        avecInterventionVehicule: true,
        avecEnvoiPostal: false,
      });

      expect(result.categorieVehicule).toBe('APRES_2012');
      expect(result.tarifBase).toBe(260); // Tarif COMPLEXE après 2012
      expect(result.coutIntervention).toBe(50);
      expect(result.total).toBe(310); // 260 + 50
    });

    it('should include envoi postal cost', () => {
      const result = calculerTarif({
        anneeVehicule: 2015,
        typeReparation: 'SIMPLE',
        avecInterventionVehicule: false,
        avecEnvoiPostal: true,
      });

      expect(result.coutEnvoi).toBe(10);
      expect(result.total).toBe(230); // 220 (SIMPLE après 2012) + 10 (envoi)
    });
  });

  describe('EXEMPLES_TARIFS', () => {
    it('should have 3 examples', () => {
      expect(EXEMPLES_TARIFS).toHaveLength(3);
    });

    it('should have Peugeot 208 example', () => {
      const peugeot = EXEMPLES_TARIFS[0];
      expect(peugeot.titre).toContain('Peugeot 208');
      expect(peugeot.calcul.total).toBe(230); // 220 (SIMPLE après 2012) + 10 (envoi)
    });

    it('should have Citroën C3 example', () => {
      const citroen = EXEMPLES_TARIFS[1];
      expect(citroen.titre).toContain('Citroën C3');
      expect(citroen.calcul.total).toBe(260); // 210 (COMPLEXE AVANT_2013) + 50 (intervention)
    });

    it('should have DS3 example', () => {
      const ds3 = EXEMPLES_TARIFS[2];
      expect(ds3.titre).toContain('DS3');
      expect(ds3.calcul.total).toBe(310); // 260 (COMPLEXE APRES_2012) + 50 (intervention)
    });
  });
});
