import { getVehiclesFromCatalog, BrandInfo } from '../utils/vehicleData';

export interface VehicleYear {
  year: string;
}

export interface VehicleModel {
  name: string;
  years: string[];
}

export interface VehicleBrand {
  brand: string;
  models: VehicleModel[];
}

class VehicleDataService {
  private vehicles: VehicleBrand[] = [];

  constructor() {
    this.loadVehicleData();
  }

  private loadVehicleData() {
    // Source unique dynamique à partir du catalogue technique
    this.vehicles = getVehiclesFromCatalog() as VehicleBrand[];
    console.log(`[VehicleDataService] Dynamic load: ${this.vehicles.length} brands from Technical Catalog.`);
  }

  getAllBrands(): string[] {
    return this.vehicles.map(v => v.brand);
  }

  getModelsByBrand(brand: string): string[] {
    const selectedBrand = this.vehicles.find(v => v.brand === brand);
    return selectedBrand ? selectedBrand.models.map(m => m.name) : [];
  }

  getYearsByModel(brand: string, model: string): string[] {
    const selectedBrand = this.vehicles.find(v => v.brand === brand);
    if (selectedBrand) {
      const selectedModel = selectedBrand.models.find(m => m.name === model);
      return selectedModel ? selectedModel.years : [];
    }
    return [];
  }

  getBrandData(brand: string): VehicleBrand | undefined {
    return this.vehicles.find(v => v.brand === brand);
  }

  getModelData(brand: string, model: string): VehicleModel | undefined {
    const selectedBrand = this.vehicles.find(v => v.brand === brand);
    return selectedBrand ? selectedBrand.models.find(m => m.name === model) : undefined;
  }
}

export const vehicleDataService = new VehicleDataService();
export default vehicleDataService;