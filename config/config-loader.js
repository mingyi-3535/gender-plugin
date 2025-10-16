import { readFileSync, existsSync, watch } from 'fs'
import yaml from 'js-yaml'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

// 修复 __dirname 问题
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 配置文件路径
const GLOBAL_CONFIG = resolve('/root/Miao-Yunzai/config/config/other.yaml')
const LOCAL_CONFIG = resolve(__dirname, 'config.yaml')

// 增强版深度合并函数
const deepMerge = (target, source) => {
  for (const key of Object.keys(source)) {
    const sourceVal = source[key]
    const targetVal = target[key]

    if (Array.isArray(sourceVal)) {
      // 数组合并去重逻辑
      target[key] = [...new Set([...(targetVal || []), ...sourceVal])]
    } else if (sourceVal && typeof sourceVal === 'object') {
      // 对象递归合并
      target[key] = deepMerge({ ...(targetVal || {}) }, sourceVal)
    } else {
      // 基础类型直接覆盖
      target[key] = sourceVal
    }
  }
  return target
}

// 配置加载函数
// 独立配置+默认配置(Miao/trss的other.yaml文件)融合
const loadConfig = () => {
  const baseConfig = {
    masterQQ: [],
    whiteQQ: [],
    whiteGroup: [],
    blackQQ: [],
    blackGroup: [],
    features: { genderGuess: true },
    permissions: {
      commands: {
        // 所有人添加或删除性别是否开启仅管理员可更改
        openadmin: false,
        addGender: ['admins'],
        // 是否开启重置权限=管理员权限
        openmaster: true,
        resetGender: []
      }
    },
    reset: []
  }

  try {
    let globalData = {}
    let localData = {}

    // 加载全局配置
    if (existsSync(GLOBAL_CONFIG)) {
      const raw = readFileSync(GLOBAL_CONFIG, 'utf8')
      globalData = yaml.load(raw) || {}
      delete globalData.features?.genderGuess
    }

    // 加载本地配置（带详细错误处理）
    if (existsSync(LOCAL_CONFIG)) {
      try {
        const raw = readFileSync(LOCAL_CONFIG, 'utf8')
        localData = yaml.load(raw) || {}
      } catch (err) {
        logger.mark('[本地配置] 解析失败:', err)
      }
    }

    // 分步合并配置
    const merged = deepMerge({}, baseConfig)
    deepMerge(merged, globalData)
    deepMerge(merged, localData)

    // 处理数组合并（增强版）
    const mergeArrays = (field) => {
      merged[field] = [
        ...new Set([
          ...(baseConfig[field] || []),
          ...(globalData[field] || []),
          ...(localData[field] || [])
        ])
      ].map(String)  // 统一转为字符串
    }

    // 合并所有数组字段
    ['blackQQ', 'blackGroup', 'masterQQ', 'reset'].forEach(mergeArrays)

    // 强制使用本地总开关
    if (typeof localData.features?.genderGuess === 'boolean') {
      merged.features.genderGuess = localData.features.genderGuess
    }
    return merged
  } catch (err) {
    logger.mark('你是男的女的[配置加载] 致命错误:', err)
    return baseConfig
  }
}

// 当前配置实例
let currentConfig = loadConfig()

// 热重载监听器（优化版）
const setupHotReload = () => {
  const reload = () => {
    try {
      const newConfig = loadConfig()
      currentConfig = newConfig
      logger.mark('[男的女的修改配置文件] 配置更新成功')
    } catch (err) {
      logger.mark('[男的女的修改配置文件] 更新失败:', err)
    }
  }

  // 带防抖的监听（500ms）
  let timer
  const callback = () => {
    clearTimeout(timer)
    timer = setTimeout(reload, 500)
  }

  // 监听两个配置文件
  ;[GLOBAL_CONFIG, LOCAL_CONFIG].forEach(file => {
    if (existsSync(file)) {
      watch(file, callback)
    }
  })
}

setupHotReload()

export default currentConfig