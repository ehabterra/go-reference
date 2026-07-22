// Lets plain Node import the project's TypeScript modules, which use
// extensionless relative specifiers (`./types`) that Node's ESM resolver
// rejects. Paired with --experimental-strip-types, this needs no bundler and
// therefore no dependency that the deploy environment might not have.
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (err) {
    if (specifier.startsWith('.') && !/\.[mc]?[jt]s$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    throw err;
  }
}
