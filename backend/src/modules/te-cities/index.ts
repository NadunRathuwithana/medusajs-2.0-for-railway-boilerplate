import { Module } from "@medusajs/framework/utils"
import TeCitiesModuleService from "./service"

export const TE_CITIES_MODULE = "teCities"

export default Module(TE_CITIES_MODULE, { service: TeCitiesModuleService })
