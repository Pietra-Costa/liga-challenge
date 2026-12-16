export type CustomerValues = { name: string; phone: string; email: string };
export type VehicleValues = {
  plate: string; type: 'carro'|'moto'|'caminhao'; brand: string; model: string;
  version: string; modelYear: number|null; fipeValueCentavos: number;
  circulationUf: string; fipeOrigin: 'api'|'manual';
};
