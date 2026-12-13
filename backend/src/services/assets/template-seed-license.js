// A provenance URL alone is not license evidence. Missing evidence stays pending.
function templateSeedLicense(template) {
  const licenseSource = typeof template.license_source === 'string' && template.license_source.trim()
    ? template.license_source.trim() : null;
  return { source: licenseSource, status: template.license_status === 'confirmed' && licenseSource ? 'confirmed' : 'pending' };
}
module.exports = { templateSeedLicense };
