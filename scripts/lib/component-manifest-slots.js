/**
 * Slot bindings and type parameters in manifests (schemaVersion 1.3.0).
 *
 * vue-component-meta describes a slot only when its bindings are a concrete
 * object type, and lists no slot whose name comes from a type parameter. A
 * manifest then showed the same empty list for "receives nothing" and "could
 * not be read". This module reads the slot types with the TypeScript checker
 * instead, so both cases are explicit, and compares the result with what the
 * runnable examples destructure.
 *
 * Contract: docs/architecture/component-manifest.md#slots-and-type-parameters
 */
import { glob, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'

import ts from 'typescript'
import { parse as parseSfc } from 'vue/compiler-sfc'

const HEADLESS_PACKAGE = '@ghostvue/vue'
const GHOST_PACKAGES = new Set([HEADLESS_PACKAGE, '@ghostvue/themes'])

/** `ElementTypes`/`NodeTypes` values in @vue/compiler-core. */
const TEMPLATE_ELEMENT_NODE = 1
const TEMPLATE_DIRECTIVE_NODE = 7

const collapse = (text) => text.replaceAll(/\s+/g, ' ').trim()

/** JSDoc of a symbol as one plain line, with `{@link X}` as inline code. */
const documentation = (symbol, checker) =>
  symbol
    ? collapse(
        ts.displayPartsToString(symbol.getDocumentationComment(checker)),
      ).replaceAll(/\{@link\s+([^\s}|]+)[^}]*\}/g, '`$1`')
    : ''

/**
 * A template that renders a slot in two branches has one type for each. What
 * only one branch passes can be `undefined` in the slot.
 */
function mergeBranches(slots) {
  const merged = new Map()
  for (const slot of slots) {
    const other = merged.get(slot.name)
    if (!other) {
      merged.set(slot.name, slot)
      continue
    }
    const names = new Set([...other.props, ...slot.props].map((p) => p.name))
    merged.set(slot.name, {
      ...slot,
      ...other,
      receivesBindings: other.receivesBindings || slot.receivesBindings,
      props: [...names].map((name) => {
        const [first, second] = [other, slot].map(({ props }) =>
          props.find((prop) => prop.name === name),
        )
        const types = new Set([
          first?.type ?? 'undefined',
          second?.type ?? 'undefined',
        ])
        return { ...(first ?? second), type: [...types].join(' | ') }
      }),
    })
  }
  return [...merged.values()]
}

/** Reads one SFC of a loaded program. */
class SlotReader {
  constructor(program, filePath) {
    this.checker = program.getTypeChecker()
    this.source = program.getSourceFile(filePath)
    this.publicNames = this.readPublicNames(program, filePath)
    this.standsFor = new Map()
    const component = this.exportsOf(this.source).find(
      ({ name }) => name === 'default',
    )
    const type = this.typeOf(component)
    const [construct] = type.getConstructSignatures()
    const [call] = type.getCallSignatures()
    if (construct) {
      // An ordinary SFC is a constructor whose instance has `$slots`.
      const instance = construct.getReturnType()
      this.typeParameters = []
      this.props = instance.getProperty('$props')
      this.slots = instance.getProperty('$slots')
    } else {
      // A generic SFC is a function of (props, context, ...).
      this.typeParameters = call?.typeParameters ?? []
      this.props = call?.parameters[0]
      const context = call?.parameters[1]
      this.slots = context && this.typeOf(context).getProperty('slots')
    }
  }

  exportsOf(source) {
    const module = source && this.checker.getSymbolAtLocation(source)
    return module ? this.checker.getExportsOfModule(module) : []
  }

  /** Names exported by the package entry next to the component. */
  readPublicNames(program, filePath) {
    const root = filePath.replaceAll('\\', '/').split('/src/')[0]
    return new Set(
      this.exportsOf(program.getSourceFile(`${root}/src/index.ts`)).map(
        ({ name }) => name,
      ),
    )
  }

  typeOf(symbol) {
    return this.checker.getNonNullableType(
      this.checker.getTypeOfSymbolAtLocation(symbol, this.source),
    )
  }

  print(type) {
    return collapse(
      this.checker
        .typeToString(type, this.source, ts.TypeFormatFlags.NoTruncation)
        // The checker qualifies names the SFC does not import itself.
        .replaceAll(/import\("[^"]*"\)\./g, ''),
    )
  }

  /**
   * The type parameter behind `NoInfer<T>` or `T` itself. Inside a branch of a
   * conditional type, that is the component's parameter it stands for.
   */
  typeParameterOf(type) {
    const base = type.flags & ts.TypeFlags.Substitution ? type.baseType : type
    return base.flags & ts.TypeFlags.TypeParameter
      ? (this.standsFor.get(base) ?? base)
      : undefined
  }

  propsWhere(matches) {
    return this.props
      ? this.typeOf(this.props)
          .getProperties()
          .filter((prop) => matches(this.typeOf(prop)))
      : []
  }

  /** `T` or `readonly T[]`. */
  propFor(parameter) {
    return this.propsWhere(
      (type) =>
        type === parameter ||
        (this.checker.isArrayType(type) &&
          this.typeParameterOf(this.checker.getTypeArguments(type)[0]) ===
            parameter),
    )[0]
  }

  readBindings(type) {
    const anonymous =
      !type.aliasSymbol &&
      (!type.symbol || type.symbol.flags & ts.SymbolFlags.TypeLiteral)
    const name = (type.aliasSymbol ?? type.symbol)?.name
    return {
      printed: this.print(type),
      isPublic: !anonymous && this.publicNames.has(name),
      props: type.getProperties().map((member) => ({
        name: member.name,
        type: this.print(
          this.checker.getTypeOfSymbolAtLocation(member, this.source),
        ),
        description: documentation(member, this.checker),
      })),
    }
  }

  readSlot(symbol, enabledBy) {
    const [signature] = this.typeOf(symbol).getCallSignatures()
    const parameter = signature?.parameters[0]
    const slot = {
      name: symbol.name,
      description: documentation(symbol, this.checker),
      ...(enabledBy ? { enabledBy } : {}),
    }
    if (!parameter) return { ...slot, receivesBindings: false, props: [] }
    const type = this.typeOf(parameter)
    const { printed, isPublic, props } = this.readBindings(type)
    // Vue types a template slot without bindings as `(props: {}) => any`.
    if (printed === '{}') return { ...slot, receivesBindings: false, props: [] }
    return {
      ...slot,
      receivesBindings: true,
      ...(isPublic ? { bindingType: printed } : {}),
      props,
    }
  }

  /**
   * `{ [TItem in T[number] as TItem['key']]?: (props) => unknown }`, where `T`
   * is the type of a prop. Any other mapped type is an error rather than a
   * silent gap.
   */
  readDynamicSlot(type) {
    const node = type.symbol?.declarations?.find(ts.isMappedTypeNode)
    const list = node?.typeParameter.constraint
    const key = node?.nameType
    const parameter =
      list &&
      ts.isIndexedAccessTypeNode(list) &&
      list.indexType.kind === ts.SyntaxKind.NumberKeyword
        ? this.checker.getTypeFromTypeNode(list.objectType)
        : undefined
    // The mapped type names its own parameter; the alias arguments say which
    // parameter of the component stands for it.
    const alias = type.aliasSymbol?.declarations?.find(
      ts.isTypeAliasDeclaration,
    )
    const index = alias?.typeParameters?.findIndex(
      (declaration) =>
        this.checker.getTypeAtLocation(declaration) === parameter,
    )
    const argument =
      index >= 0 ? this.typeParameterOf(type.aliasTypeArguments[index]) : null
    const prop = argument && this.propFor(argument)
    const signature =
      node?.type && ts.isFunctionTypeNode(node.type) && node.type
    if (
      !prop ||
      !signature ||
      !key ||
      !ts.isIndexedAccessTypeNode(key) ||
      !ts.isLiteralTypeNode(key.indexType) ||
      !ts.isStringLiteral(key.indexType.literal)
    ) {
      throw new Error(
        `slots of type ${this.print(type)} are named by data in a form the manifest generator cannot describe`,
      )
    }
    const field = key.indexType.literal.text
    const item = node.typeParameter.name.text.replace(/^T(?=[A-Z])/, '')
    const inheritedFrom = prop
      .getJsDocTags(this.checker)
      .find(({ name }) => name === 'inheritedFrom')
    const { printed, props } = this.readBindings(
      this.checker.getTypeFromTypeNode(signature.parameters[0].type),
    )
    return {
      pattern: `\${${item.charAt(0).toLowerCase()}${item.slice(1)}.${field}}`,
      source: `${prop.name}[].${field}`,
      ...(inheritedFrom
        ? { inheritedFrom: ts.displayPartsToString(inheritedFrom.text).trim() }
        : {}),
      bindingType: printed,
      props,
      description: documentation(type.aliasSymbol, this.checker),
    }
  }

  /**
   * `[T] extends [never] ? Cells : Omit<Cells, 'name'> & { name?: … }`, where a
   * prop lists `T`: the slots of the first branch, and the named ones of the
   * second, which that prop turns on.
   */
  collectOptIn(type, result) {
    const { checkType, trueType, falseType } = type.root.node
    const alias = type.aliasSymbol?.declarations?.find(
      ts.isTypeAliasDeclaration,
    )
    // The branches name the parameters of the alias.
    alias?.typeParameters?.forEach((declaration, index) => {
      const argument = this.typeParameterOf(type.aliasTypeArguments[index])
      if (argument)
        this.standsFor.set(
          this.checker.getTypeAtLocation(declaration),
          argument,
        )
    })
    const parameter =
      ts.isTupleTypeNode(checkType) &&
      this.typeParameterOf(
        this.checker.getTypeFromTypeNode(checkType.elements[0]),
      )
    const enabledBy = parameter && this.propFor(parameter)?.name
    const named =
      ts.isIntersectionTypeNode(falseType) &&
      falseType.types.find(ts.isTypeLiteralNode)
    if (!enabledBy || !named)
      throw new Error(
        `slots of type ${this.print(type)} depend on a condition the manifest generator cannot describe`,
      )
    this.collect(this.checker.getTypeFromTypeNode(trueType), result)
    for (const slot of this.checker.getTypeFromTypeNode(named).getProperties())
      result.slots.push(this.readSlot(slot, enabledBy))
  }

  /** Collects slots from the parts of a slots type. */
  collect(type, result) {
    const [target, keys] = type.aliasTypeArguments ?? []
    const optIn = keys && this.typeParameterOf(keys)
    if (type.aliasSymbol?.name === 'Omit' && optIn) {
      this.collect(target, result)
    } else if (type.aliasSymbol?.name === 'Pick' && optIn) {
      const enabledBy = this.propFor(optIn)?.name
      if (!enabledBy)
        throw new Error(
          `no prop lists the names of the opt-in slots ${this.print(type)}`,
        )
      for (const slot of target.getProperties())
        result.slots.push(this.readSlot(slot, enabledBy))
    } else if (type.flags & ts.TypeFlags.Conditional) {
      this.collectOptIn(type, result)
    } else if (type.isIntersection()) {
      for (const part of type.types) this.collect(part, result)
    } else if (type.getProperties().length > 0) {
      for (const slot of type.getProperties())
        result.slots.push(this.readSlot(slot))
    } else if (
      type.objectFlags & ts.ObjectFlags.Mapped &&
      !this.checker.getIndexInfoOfType(type, ts.IndexKind.String)
    ) {
      result.dynamicSlots.push(this.readDynamicSlot(type))
    }
    return result
  }

  readTypeParameters() {
    return this.typeParameters.map((parameter) => {
      const declaration = parameter.symbol.declarations[0]
      const uses = new RegExp(`\\b${parameter.symbol.name}\\b`)
      const direct = this.propFor(parameter)
      const names = (
        direct
          ? [direct]
          : this.propsWhere((type) => uses.test(this.print(type)))
      ).map(({ name }) => `\`${name}\``)
      return {
        name: parameter.symbol.name,
        ...(declaration.constraint
          ? { constraint: collapse(declaration.constraint.getText()) }
          : {}),
        description:
          names.length > 0 ? `Inferred from ${names.join(', ')}.` : '',
      }
    })
  }

  read() {
    const result = this.slots
      ? this.collect(this.typeOf(this.slots), { slots: [], dynamicSlots: [] })
      : { slots: [], dynamicSlots: [] }
    return {
      dynamicSlots: result.dynamicSlots,
      slots: mergeBranches(result.slots),
      typeParameters: this.readTypeParameters(),
    }
  }
}

/**
 * Slots, data-named slots and type parameters of one SFC. `type` strings are
 * as the checker prints them; the caller normalizes them like every other
 * manifest type.
 */
export function readSlotContract(program, filePath) {
  return new SlotReader(program, filePath).read()
}

/** Each slot must say whether it receives bindings. */
export function validateSlotBindings(entries) {
  return entries.flatMap(({ file, manifest }) =>
    (manifest.slots ?? [])
      .filter((slot) => typeof slot.receivesBindings !== 'boolean')
      .map(
        (slot) =>
          `${file}: slot "${slot.name}" does not say whether it receives bindings (receivesBindings). Run pnpm manifests:write`,
      ),
  )
}

/** Local name of each Ghost component a script block imports. */
function readComponentImports(descriptor) {
  const imports = new Map()
  for (const block of [descriptor.script, descriptor.scriptSetup]) {
    if (!block) continue
    const file = ts.createSourceFile(
      'example.ts',
      block.content,
      ts.ScriptTarget.Latest,
      false,
      ts.ScriptKind.TS,
    )
    for (const statement of file.statements) {
      if (!ts.isImportDeclaration(statement)) continue
      const from = statement.moduleSpecifier.text
      const bindings = statement.importClause?.namedBindings
      if (
        !GHOST_PACKAGES.has(from) ||
        !bindings ||
        !ts.isNamedImports(bindings)
      )
        continue
      for (const { name, propertyName } of bindings.elements)
        imports.set(name.text, {
          component: (propertyName ?? name).text,
          package: from,
        })
    }
  }
  return imports
}

/** Top-level names a slot parameter such as `{ row: { id }, value }` takes. */
function destructuredNames(expression) {
  if (!expression) return []
  const file = ts.createSourceFile(
    'slot.ts',
    `(${expression}) => {}`,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TS,
  )
  const parameter = file.statements[0]?.expression?.parameters?.[0]
  if (!parameter || !ts.isObjectBindingPattern(parameter.name)) return []
  return parameter.name.elements
    .filter(({ dotDotDotToken }) => !dotDotDotToken)
    .map(({ name, propertyName }) => (propertyName ?? name).text)
}

/** Slots that an SFC template fills on Ghost components it imports. */
export function readSlotUsages(source) {
  const { descriptor } = parseSfc(source)
  const imports = readComponentImports(descriptor)
  const usages = []
  const slotDirective = (node) =>
    node.props?.find(
      (prop) => prop.type === TEMPLATE_DIRECTIVE_NODE && prop.name === 'slot',
    )
  const record = (owner, directive) => {
    // `#[name]` can be any slot, so there is nothing to compare it with.
    if (directive.arg && !directive.arg.isStatic) return
    usages.push({
      component: owner.component,
      package: owner.package,
      slot: directive.arg?.content ?? 'default',
      bindings: destructuredNames(directive.exp?.loc.source),
    })
  }
  const visit = (node) => {
    const owner =
      node.type === TEMPLATE_ELEMENT_NODE ? imports.get(node.tag) : undefined
    if (owner) {
      const own = slotDirective(node)
      if (own) record(owner, own)
      for (const child of node.children) {
        const directive = child.tag === 'template' && slotDirective(child)
        if (directive) record(owner, directive)
      }
    }
    for (const child of node.children ?? []) visit(child)
  }
  if (descriptor.template?.ast) visit(descriptor.template.ast)
  return usages
}

/**
 * Every binding an example destructures must be in the manifest a reader
 * would use for it: the themed entry when it records the slot, else the
 * headless one, and for a name in neither the data-named slots.
 */
export function validateSlotUsages(entries, examples) {
  const manifests = new Map(
    entries.map((entry) => [
      `${entry.manifest.package} ${entry.manifest.name}`,
      entry,
    ]),
  )
  const violations = []
  for (const { file, source } of examples) {
    for (const usage of readSlotUsages(source)) {
      const candidates = [usage.package, HEADLESS_PACKAGE]
        .map((name) => manifests.get(`${name} ${usage.component}`))
        .filter(Boolean)
      if (candidates.length === 0) continue
      const owner =
        candidates.find(({ manifest }) =>
          manifest.slots?.some(({ name }) => name === usage.slot),
        ) ?? candidates.at(-1)
      const named = owner.manifest.slots?.find(
        ({ name }) => name === usage.slot,
      )
      const dynamic = candidates.flatMap(
        ({ manifest }) => manifest.dynamicSlots ?? [],
      )
      // Until its prop lists the name, an opt-in slot is an ordinary column.
      const slots = [
        ...(named ? [named] : []),
        ...(!named || named.enabledBy ? dynamic : []),
      ]
      const known = new Set(
        slots.flatMap(({ props }) => props.map(({ name }) => name)),
      )
      for (const binding of usage.bindings) {
        if (known.has(binding)) continue
        violations.push(
          `${file}: #${usage.slot} of ${usage.component} destructures "${binding}", which ${owner.file} does not list`,
        )
      }
    }
  }
  return violations
}

/** Runnable examples, as `{ file, source }`. */
export async function readExampleSources(repositoryRoot) {
  const examples = []
  for await (const path of glob('examples/*/*.vue', { cwd: repositoryRoot })) {
    examples.push({
      file: path.split(/[\\/]/).join(posix.sep),
      source: await readFile(join(repositoryRoot, path), 'utf8'),
    })
  }
  return examples.sort((left, right) => (left.file < right.file ? -1 : 1))
}
