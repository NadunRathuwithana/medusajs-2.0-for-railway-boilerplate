import { model } from "@medusajs/framework/utils"

/**
 * A delivery city from Trans Express's city list, cleaned for customers.
 * `te_id` is Trans Express's own city id: it goes on the order so the parcel
 * can be booked without anyone guessing the city again.
 */
const TeCity = model.define("te_city", {
  id: model.id({ prefix: "tec" }).primaryKey(),
  te_id: model.number().unique(),
  name: model.text(),
  is_active: model.boolean().default(true),
})

export default TeCity
