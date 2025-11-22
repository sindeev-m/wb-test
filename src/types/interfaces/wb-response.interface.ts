import WbWarehouse from './wb-warehouse.interface.js'

export default interface WbResponse {
    response: {
        data: {
            dtNextBox: string
            dtTillMax: string
            warehouseList: WbWarehouse[]
        };
    };
}