# OAI-PMH schemas (test fixtures)

Unmodified copies of the published schemas, used by `scripts/test-oai.js` to
validate the `/oai` responses with `xmllint` and no network access:

- `OAI-PMH.xsd`, `oai_dc.xsd`, `oai-identifier.xsd` from https://www.openarchives.org/OAI/2.0/
- `simpledc20021212.xsd` from https://dublincore.org/schemas/xmls/
- `xml.xsd` from https://www.w3.org/2001/03/xml.xsd

`catalog.xml` points the schemas' own import URLs at these copies; `all.xsd`
imports the three schemas a response uses.
