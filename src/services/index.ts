// 🚀 SUPERIA COM2000 - Services Supabase
// Export centralisé de tous les services CRUD

export { clientService } from './clientService';
export type { Client, CreateClientData, UpdateClientData } from './clientService';

export { interventionService } from './interventionService';
export type { Intervention, CreateInterventionData } from './interventionService';

export { stockService } from './stockService';
export type { Piece, CreatePieceData } from './stockService';

export { factureService } from './factureService';
export type { Facture, CreateFactureData } from './factureService';
