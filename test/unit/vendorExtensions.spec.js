"use strict";

const assert = require("node:assert/strict");
const DefinitionGenerator = require("../../src/definitionGenerator");

describe("Custom model vendor extensions", function () {
  async function generateOpenAPI(models, version = "3.0.0") {
    const serverless = {
      processedInput: {
        options: {
          openApiVersion: version,
        },
      },
      service: {
        service: "test-service",
        provider: {},
        custom: {
          documentation: {
            title: "Test API",
            version: "1.0.0",
            models,
          },
        },
        getAllFunctions: () => [],
      },
    };

    const logger = {
      verbose: () => {},
      notice: () => {},
      warn: () => {},
      error: () => {},
      success: () => {},
    };

    const generator = new DefinitionGenerator(serverless, logger);

    await generator.parse();

    return generator.openAPI;
  }

  function createModel(extensions = {}) {
    return {
      name: "ExampleObject",
      contentType: "application/json",
      schema: {
        type: "object",
        properties: {
          name: {
            type: "string",
          },
        },
      },
      ...extensions,
    };
  }

  it("preserves x-internal-group", async function () {
    const openAPI = await generateOpenAPI([
      createModel({
        "x-internal-group": "events",
      }),
    ]);

    assert.equal(
      openAPI.components.schemas.ExampleObject["x-internal-group"],
      "events"
    );
  });

  it("preserves x-internal-path", async function () {
    const openAPI = await generateOpenAPI([
      createModel({
        "x-internal-path": "models/events",
      }),
    ]);

    assert.equal(
      openAPI.components.schemas.ExampleObject["x-internal-path"],
      "models/events"
    );
  });

  it("preserves multiple vendor extensions", async function () {
    const openAPI = await generateOpenAPI([
      createModel({
        "x-internal-group": "events",
        "x-internal-path": "models/events",
        "x-custom-extension": true,
      }),
    ]);

    const schema = openAPI.components.schemas.ExampleObject;

    assert.equal(schema["x-internal-group"], "events");
    assert.equal(schema["x-internal-path"], "models/events");
    assert.equal(schema["x-custom-extension"], true);
  });

  it("does not copy non-extension model properties", async function () {
    const openAPI = await generateOpenAPI([
      createModel({
        customProperty: "do not copy",
      }),
    ]);

    const schema = openAPI.components.schemas.ExampleObject;

    assert.equal(schema.customProperty, undefined);
    assert.equal(schema.contentType, undefined);
  });

  it("does not modify ordinary schema properties", async function () {
    const openAPI = await generateOpenAPI([
      createModel({
        "x-internal-group": "events",
      }),
    ]);

    const schema = openAPI.components.schemas.ExampleObject;

    assert.equal(schema.type, "object");
    assert.equal(schema.properties.name.type, "string");
  });

  it("supports models without vendor extensions", async function () {
    const openAPI = await generateOpenAPI([
      createModel(),
    ]);

    assert.deepEqual(
      openAPI.components.schemas.ExampleObject,
      {
        type: "object",
        properties: {
          name: {
            type: "string",
          },
        },
      }
    );
  });

  it("preserves extensions in OpenAPI 3.1", async function () {
    const openAPI = await generateOpenAPI(
      [
        createModel({
          "x-internal-group": "events",
          "x-internal-path": "models/events",
        }),
      ],
      "3.1.0"
    );

    const schema = openAPI.components.schemas.ExampleObject;

    assert.equal(schema["x-internal-group"], "events");
    assert.equal(schema["x-internal-path"], "models/events");
  });
});

