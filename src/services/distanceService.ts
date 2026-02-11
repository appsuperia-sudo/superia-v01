/**
 * Service de calcul de distance depuis un code postal vers l'atelier
 * Atelier : 35890 Bourg-des-Comptes
 */

// Coordonnées de l'atelier à Bourg-des-Comptes
const ATELIER_COORDS = {
  lat: 47.9333,
  lon: -1.7500,
  codePostal: '35890',
  ville: 'Bourg-des-Comptes'
};

// Cache des codes postaux -> coordonnées
const codePostalCache: Map<string, { lat: number; lon: number; ville: string }> = new Map();

class DistanceService {
  /**
   * Calculer la distance entre un code postal et l'atelier
   */
  async calculateDistance(codePostalClient: string, codePostalAtelier: string = '35890'): Promise<{ km: number; heures: string }> {
    try {
      console.log(`📍 Calcul distance ${codePostalClient} → ${codePostalAtelier}`);

      // Récupérer les coordonnées du code postal client
      const clientCoords = await this.getCoordinatesFromPostalCode(codePostalClient);
      if (!clientCoords) {
        throw new Error('Code postal non trouvé');
      }

      // Calculer la distance à vol d'oiseau
      const distanceVolOiseau = this.haversineDistance(
        clientCoords.lat,
        clientCoords.lon,
        ATELIER_COORDS.lat,
        ATELIER_COORDS.lon
      );

      // Estimation route (facteur 1.3 pour tenir compte des routes)
      const distanceRoute = Math.round(distanceVolOiseau * 1.3);

      // Estimation temps (moyenne 60 km/h en tenant compte des routes)
      const tempsMinutes = Math.round(distanceRoute / 60 * 60);
      const heures = Math.floor(tempsMinutes / 60);
      const minutes = tempsMinutes % 60;

      const heuresStr = heures > 0
        ? `${heures}h${minutes > 0 ? minutes.toString().padStart(2, '0') : '00'}`
        : `${minutes} min`;

      console.log(`✅ Distance calculée: ${distanceRoute} km (${heuresStr})`);

      return {
        km: distanceRoute,
        heures: heuresStr
      };
    } catch (error) {
      console.error('❌ Erreur calcul distance:', error);
      throw error;
    }
  }

  /**
   * Obtenir les coordonnées à partir d'un code postal français
   * Utilise l'API gratuite geo.api.gouv.fr
   */
  private async getCoordinatesFromPostalCode(codePostal: string): Promise<{ lat: number; lon: number; ville: string } | null> {
    // Vérifier le cache
    if (codePostalCache.has(codePostal)) {
      return codePostalCache.get(codePostal)!;
    }

    try {
      // API gouvernementale française (gratuite, pas de clé API)
      const response = await fetch(
        `https://geo.api.gouv.fr/communes?codePostal=${codePostal}&fields=nom,centre&format=json`
      );

      if (!response.ok) {
        throw new Error('Erreur API geo.api.gouv.fr');
      }

      const data = await response.json();

      if (data && data.length > 0) {
        const commune = data[0];
        const coords = {
          lat: commune.centre?.coordinates?.[1] || 0,
          lon: commune.centre?.coordinates?.[0] || 0,
          ville: commune.nom || ''
        };

        // Mettre en cache
        codePostalCache.set(codePostal, coords);

        return coords;
      }

      return null;
    } catch (error) {
      console.error('❌ Erreur géocodage:', error);

      // Fallback: estimation basée sur le département
      return this.estimateFromDepartment(codePostal);
    }
  }

  /**
   * Estimation grossière basée sur le département (fallback)
   */
  private estimateFromDepartment(codePostal: string): { lat: number; lon: number; ville: string } | null {
    const dept = codePostal.substring(0, 2);

    // Coordonnées approximatives des préfectures
    const DEPT_COORDS: Record<string, { lat: number; lon: number; ville: string }> = {
      '01': { lat: 46.2044, lon: 5.2254, ville: 'Ain' },
      '02': { lat: 49.5648, lon: 3.6206, ville: 'Aisne' },
      '03': { lat: 46.5667, lon: 3.3333, ville: 'Allier' },
      '04': { lat: 44.0833, lon: 6.2333, ville: 'Alpes-de-Haute-Provence' },
      '05': { lat: 44.5667, lon: 6.0833, ville: 'Hautes-Alpes' },
      '06': { lat: 43.7000, lon: 7.2500, ville: 'Alpes-Maritimes' },
      '07': { lat: 44.7333, lon: 4.6000, ville: 'Ardèche' },
      '08': { lat: 49.7500, lon: 4.7167, ville: 'Ardennes' },
      '09': { lat: 42.9667, lon: 1.6000, ville: 'Ariège' },
      '10': { lat: 48.3000, lon: 4.0833, ville: 'Aube' },
      '11': { lat: 43.2167, lon: 2.3500, ville: 'Aude' },
      '12': { lat: 44.3500, lon: 2.5667, ville: 'Aveyron' },
      '13': { lat: 43.3000, lon: 5.4000, ville: 'Bouches-du-Rhône' },
      '14': { lat: 49.1833, lon: -0.3667, ville: 'Calvados' },
      '15': { lat: 44.9333, lon: 2.4333, ville: 'Cantal' },
      '16': { lat: 45.6500, lon: 0.1500, ville: 'Charente' },
      '17': { lat: 46.1667, lon: -1.1500, ville: 'Charente-Maritime' },
      '18': { lat: 47.0833, lon: 2.4000, ville: 'Cher' },
      '19': { lat: 45.2667, lon: 1.7667, ville: 'Corrèze' },
      '21': { lat: 47.3167, lon: 5.0167, ville: 'Côte-d\'Or' },
      '22': { lat: 48.5167, lon: -2.7667, ville: 'Côtes-d\'Armor' },
      '23': { lat: 46.1667, lon: 1.8667, ville: 'Creuse' },
      '24': { lat: 45.1833, lon: 0.7167, ville: 'Dordogne' },
      '25': { lat: 47.2333, lon: 6.0333, ville: 'Doubs' },
      '26': { lat: 44.9333, lon: 4.8833, ville: 'Drôme' },
      '27': { lat: 49.0167, lon: 1.1500, ville: 'Eure' },
      '28': { lat: 48.4500, lon: 1.4833, ville: 'Eure-et-Loir' },
      '29': { lat: 48.3833, lon: -4.4833, ville: 'Finistère' },
      '30': { lat: 43.8333, lon: 4.3500, ville: 'Gard' },
      '31': { lat: 43.6000, lon: 1.4333, ville: 'Haute-Garonne' },
      '32': { lat: 43.6500, lon: 0.5833, ville: 'Gers' },
      '33': { lat: 44.8333, lon: -0.5667, ville: 'Gironde' },
      '34': { lat: 43.6000, lon: 3.8833, ville: 'Hérault' },
      '35': { lat: 48.1167, lon: -1.6833, ville: 'Ille-et-Vilaine' },
      '36': { lat: 46.8167, lon: 1.6833, ville: 'Indre' },
      '37': { lat: 47.3833, lon: 0.6833, ville: 'Indre-et-Loire' },
      '38': { lat: 45.1833, lon: 5.7167, ville: 'Isère' },
      '39': { lat: 46.6833, lon: 5.5500, ville: 'Jura' },
      '40': { lat: 43.8833, lon: -0.5000, ville: 'Landes' },
      '41': { lat: 47.5833, lon: 1.3333, ville: 'Loir-et-Cher' },
      '42': { lat: 45.4333, lon: 4.3833, ville: 'Loire' },
      '43': { lat: 45.0500, lon: 3.8833, ville: 'Haute-Loire' },
      '44': { lat: 47.2167, lon: -1.5500, ville: 'Loire-Atlantique' },
      '45': { lat: 47.9000, lon: 1.9000, ville: 'Loiret' },
      '46': { lat: 44.4500, lon: 1.4333, ville: 'Lot' },
      '47': { lat: 44.2000, lon: 0.6167, ville: 'Lot-et-Garonne' },
      '48': { lat: 44.5167, lon: 3.5000, ville: 'Lozère' },
      '49': { lat: 47.4667, lon: -0.5500, ville: 'Maine-et-Loire' },
      '50': { lat: 49.1167, lon: -1.0833, ville: 'Manche' },
      '51': { lat: 49.0500, lon: 4.0333, ville: 'Marne' },
      '52': { lat: 48.1000, lon: 5.1333, ville: 'Haute-Marne' },
      '53': { lat: 48.0667, lon: -0.7667, ville: 'Mayenne' },
      '54': { lat: 48.6833, lon: 6.1833, ville: 'Meurthe-et-Moselle' },
      '55': { lat: 49.1667, lon: 5.3833, ville: 'Meuse' },
      '56': { lat: 47.6500, lon: -2.7500, ville: 'Morbihan' },
      '57': { lat: 49.1167, lon: 6.1833, ville: 'Moselle' },
      '58': { lat: 47.0000, lon: 3.1500, ville: 'Nièvre' },
      '59': { lat: 50.6333, lon: 3.0667, ville: 'Nord' },
      '60': { lat: 49.4333, lon: 2.0833, ville: 'Oise' },
      '61': { lat: 48.4333, lon: 0.0833, ville: 'Orne' },
      '62': { lat: 50.2833, lon: 2.7833, ville: 'Pas-de-Calais' },
      '63': { lat: 45.7833, lon: 3.0833, ville: 'Puy-de-Dôme' },
      '64': { lat: 43.3000, lon: -0.3667, ville: 'Pyrénées-Atlantiques' },
      '65': { lat: 43.2333, lon: 0.0833, ville: 'Hautes-Pyrénées' },
      '66': { lat: 42.7000, lon: 2.9000, ville: 'Pyrénées-Orientales' },
      '67': { lat: 48.5833, lon: 7.7500, ville: 'Bas-Rhin' },
      '68': { lat: 47.7500, lon: 7.3333, ville: 'Haut-Rhin' },
      '69': { lat: 45.7500, lon: 4.8500, ville: 'Rhône' },
      '70': { lat: 47.6333, lon: 6.1500, ville: 'Haute-Saône' },
      '71': { lat: 46.7833, lon: 4.8500, ville: 'Saône-et-Loire' },
      '72': { lat: 47.9833, lon: 0.2000, ville: 'Sarthe' },
      '73': { lat: 45.5667, lon: 5.9167, ville: 'Savoie' },
      '74': { lat: 46.0667, lon: 6.4167, ville: 'Haute-Savoie' },
      '75': { lat: 48.8566, lon: 2.3522, ville: 'Paris' },
      '76': { lat: 49.4333, lon: 1.1000, ville: 'Seine-Maritime' },
      '77': { lat: 48.5333, lon: 2.6500, ville: 'Seine-et-Marne' },
      '78': { lat: 48.8000, lon: 2.1333, ville: 'Yvelines' },
      '79': { lat: 46.3167, lon: -0.4667, ville: 'Deux-Sèvres' },
      '80': { lat: 49.9000, lon: 2.3000, ville: 'Somme' },
      '81': { lat: 43.9333, lon: 2.1500, ville: 'Tarn' },
      '82': { lat: 44.0167, lon: 1.3500, ville: 'Tarn-et-Garonne' },
      '83': { lat: 43.1333, lon: 6.0167, ville: 'Var' },
      '84': { lat: 43.9500, lon: 4.8000, ville: 'Vaucluse' },
      '85': { lat: 46.6667, lon: -1.4333, ville: 'Vendée' },
      '86': { lat: 46.5833, lon: 0.3333, ville: 'Vienne' },
      '87': { lat: 45.8333, lon: 1.2500, ville: 'Haute-Vienne' },
      '88': { lat: 48.1833, lon: 6.4500, ville: 'Vosges' },
      '89': { lat: 47.8000, lon: 3.5667, ville: 'Yonne' },
      '90': { lat: 47.6333, lon: 6.8667, ville: 'Territoire de Belfort' },
      '91': { lat: 48.6333, lon: 2.4500, ville: 'Essonne' },
      '92': { lat: 48.8833, lon: 2.2167, ville: 'Hauts-de-Seine' },
      '93': { lat: 48.9167, lon: 2.4500, ville: 'Seine-Saint-Denis' },
      '94': { lat: 48.7833, lon: 2.4667, ville: 'Val-de-Marne' },
      '95': { lat: 49.0333, lon: 2.0667, ville: 'Val-d\'Oise' },
    };

    return DEPT_COORDS[dept] || null;
  }

  /**
   * Formule de Haversine pour calculer la distance entre 2 points GPS
   */
  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Rayon de la Terre en km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}

export const distanceService = new DistanceService();
