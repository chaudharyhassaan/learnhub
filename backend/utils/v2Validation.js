const { body } = require('express-validator');

// Reject duplicate identifiers, including alternate casing of the same ID.
function idList(field, min, max) {
  return body(field).isArray({ min, max }).bail().custom(ids =>
    ids.every(id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)) &&
    new Set(ids.map(id => id.toLowerCase())).size === ids.length
  ).withMessage('Provide distinct valid IDs.');
}

module.exports = { idList };
