/**
 * M1 工具清单（13 个 = 7 读 + 6 写）的唯一事实来源。
 * 这里不 import electron / SQLite：MCP 桥进程（ELECTRON_RUN_AS_NODE）也要用它生成 tools/list。
 */
export type AgentToolLevel = 'read' | 'write'

export type AgentSchemaType = 'object' | 'array' | 'string' | 'integer' | 'number' | 'boolean'

/** 手写校验器支持的 JSON Schema 子集（不引新依赖） */
export interface AgentJsonSchema {
  type: AgentSchemaType | AgentSchemaType[]
  description?: string
  enum?: Array<string | number>
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  minItems?: number
  maxItems?: number
  items?: AgentJsonSchema
  properties?: Record<string, AgentJsonSchema>
  required?: string[]
  additionalProperties?: boolean
  default?: unknown
}

export interface AgentToolMeta {
  name: string
  description: string
  level: AgentToolLevel
  inputSchema: AgentJsonSchema
}

const IDS_SCHEMA: AgentJsonSchema = {
  type: 'array',
  items: { type: 'integer', minimum: 1 },
  minItems: 1,
  maxItems: 200,
  description: '照片 id 列表，最多 200 个（自动去重）'
}

const INNER_STRING = (maxLength: number, description: string): AgentJsonSchema => ({
  type: 'string',
  maxLength,
  description
})

const NO_PARAMS: AgentJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {}
}

/** FilterState 白名单字段（save_smart_folder 用；不含路径与临时字段） */
const SMART_FILTER_SCHEMA: AgentJsonSchema = {
  type: 'object',
  additionalProperties: false,
  description: '筛选条件（FilterState 子集）',
  properties: {
    query: INNER_STRING(200, '按文件名、备注、标签名搜索的文字'),
    tagIds: {
      type: 'array',
      items: { type: 'integer', minimum: 1 },
      maxItems: 20,
      description: '标签 id 列表；多个标签取交集'
    },
    folderId: { type: 'integer', minimum: 1, description: '文件夹 id' },
    minRating: { type: 'integer', minimum: 0, maximum: 5, description: '最低星级（0-5）' },
    flag: { type: 'string', enum: ['pick', 'reject', 'none'], description: '旗标条件' },
    dateFrom: INNER_STRING(40, '拍摄时间下限（ISO 日期或时间）'),
    dateTo: INNER_STRING(40, '拍摄时间上限（只写日期时包含当天整天）'),
    camera: INNER_STRING(100, '相机型号关键字（匹配 EXIF camera，忽略大小写）'),
    lens: INNER_STRING(100, '镜头型号关键字（匹配 EXIF lens，忽略大小写）'),
    colorFamily: {
      type: 'string',
      enum: ['black', 'gray', 'white', 'red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'],
      description: '画面主色'
    },
    orientation: {
      type: 'string',
      enum: ['landscape', 'portrait', 'square'],
      description: '横 / 竖 / 方'
    },
    minAiScore: { type: 'integer', minimum: 0, maximum: 100, description: 'AI 评分下限（0-100）' },
    unscored: { type: 'boolean', description: '只看还没被 AI 评过分的' },
    sort: {
      type: 'string',
      enum: ['added', 'name', 'mtime', 'rating', 'size', 'ai'],
      description: '排序方式'
    }
  }
}

export const AGENT_TOOL_METAS: AgentToolMeta[] = [
  {
    name: 'search_photos',
    description:
      '按条件筛选图库里的照片（只读）。多个条件为 AND 关系；结果字段已裁剪。limit 默认 20、上限 50。',
    level: 'read',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: INNER_STRING(200, '按文件名、备注、标签名搜索的文字'),
        tags: {
          type: 'array',
          items: { type: 'integer', minimum: 1 },
          maxItems: 20,
          description: '标签 id 列表；多个标签取交集，父标签自动包含子标签'
        },
        folderId: { type: 'integer', minimum: 1, description: '只返回该文件夹里的照片' },
        ratingMin: { type: 'integer', minimum: 0, maximum: 5, description: '最低星级（0-5）' },
        flag: { type: 'string', enum: ['pick', 'reject', 'none'], description: '旗标：pick 留用 / reject 淘汰 / none 未标记' },
        dateFrom: INNER_STRING(40, '拍摄时间下限（ISO 日期或时间，按拍摄时间过滤，如 2026-11-01）'),
        dateTo: INNER_STRING(40, '拍摄时间上限（只写日期时包含当天整天）'),
        camera: INNER_STRING(100, '相机型号关键字（匹配 EXIF camera，忽略大小写）'),
        lens: INNER_STRING(100, '镜头型号关键字（匹配 EXIF lens，忽略大小写）'),
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 20, description: '返回条数，默认 20，最大 50' },
        offset: { type: 'integer', minimum: 0, default: 0, description: '跳过条数，用于翻页' }
      }
    }
  },
  {
    name: 'get_photo',
    description:
      '查看单张照片详情：文件名、路径、尺寸、EXIF 摘要、星级、旗标、标签、所在文件夹与备注（只读）。',
    level: 'read',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      properties: {
        id: { type: 'integer', minimum: 1, description: '照片 id' }
      }
    }
  },
  {
    name: 'list_tags',
    description: '列出全部标签（含层级 parentId 与照片计数），只读。',
    level: 'read',
    inputSchema: NO_PARAMS
  },
  {
    name: 'list_folders',
    description: '列出全部文件夹（含层级 parentId 与照片计数），只读。',
    level: 'read',
    inputSchema: NO_PARAMS
  },
  {
    name: 'list_smart_folders',
    description: '列出全部智能文件夹及其筛选定义，只读。',
    level: 'read',
    inputSchema: NO_PARAMS
  },
  {
    name: 'stats_overview',
    description: '查看图库总览：照片总数、丢失数、回收站数、标签/文件夹/智能文件夹数量，只读。',
    level: 'read',
    inputSchema: NO_PARAMS
  },
  {
    name: 'find_duplicates',
    description: '找出疑似重复的照片分组（只读报告，不删除任何照片）。',
    level: 'read',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: '最多返回多少组，默认 10，最大 50' }
      }
    }
  },
  {
    name: 'tag_photos',
    description:
      '给一批照片添加或移除标签（只写图库索引）。tag 可以是标签名或标签 id；create 为 true 时按名称新建不存在的标签。',
    level: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['ids', 'tag', 'action'],
      properties: {
        ids: IDS_SCHEMA,
        tag: {
          type: ['string', 'integer'],
          minLength: 1,
          minimum: 1,
          maxLength: 100,
          description: '标签名（字符串）或标签 id（正整数）'
        },
        action: { type: 'string', enum: ['add', 'remove'], description: 'add 添加 / remove 移除' },
        create: { type: 'boolean', default: false, description: 'action=add 且标签不存在时，按名称新建（默认 false）' }
      }
    }
  },
  {
    name: 'set_rating',
    description: '给一批照片设置星级（0-5 的整数，0 表示清除星级）。只写图库索引。',
    level: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['ids', 'rating'],
      properties: {
        ids: IDS_SCHEMA,
        rating: { type: 'integer', minimum: 0, maximum: 5, description: '星级 0-5' }
      }
    }
  },
  {
    name: 'set_flag',
    description: '给一批照片设置旗标：pick 留用 / reject 淘汰 / none 清除标记。只写图库索引。',
    level: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['ids', 'flag'],
      properties: {
        ids: IDS_SCHEMA,
        flag: { type: 'string', enum: ['pick', 'reject', 'none'], description: '旗标' }
      }
    }
  },
  {
    name: 'add_to_folder',
    description: '把一批照片加入指定文件夹（只改图库索引归属，不移动磁盘文件）。',
    level: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['folderId', 'ids'],
      properties: {
        folderId: { type: 'integer', minimum: 1, description: '目标文件夹 id' },
        ids: IDS_SCHEMA
      }
    }
  },
  {
    name: 'set_note',
    description: '写入单张照片的备注（覆盖原备注，最长 2000 字）。只写图库索引。',
    level: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'note'],
      properties: {
        id: { type: 'integer', minimum: 1, description: '照片 id' },
        note: { type: 'string', maxLength: 2000, description: '备注内容，最长 2000 字' }
      }
    }
  },
  {
    name: 'save_smart_folder',
    description: '按给定筛选条件保存或更新同名智能文件夹（只写图库索引）。',
    level: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'filter'],
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 100, description: '智能文件夹名称，同名会覆盖筛选条件' },
        filter: SMART_FILTER_SCHEMA
      }
    }
  }
]

export function listAgentToolMetas(): AgentToolMeta[] {
  return AGENT_TOOL_METAS
}

export function findAgentToolMeta(name: string): AgentToolMeta | null {
  return AGENT_TOOL_METAS.find((tool) => tool.name === name) ?? null
}
