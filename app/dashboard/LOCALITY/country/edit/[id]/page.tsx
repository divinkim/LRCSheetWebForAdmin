"use client";

import { localityConfigs } from "../../../_config";
import { LocalityEdit } from "../../../_ui";

export default function EditCountryPage() {
  return <LocalityEdit config={localityConfigs.country} />;
}
