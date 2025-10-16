import plugin from '../../../lib/plugins/plugin.js'
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path'
import { readFileSync, writeFileSync} from 'fs'
import config from '../config/config-loader.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const GENDER_DATA_PATH = resolve(__dirname, '../data/gender.json')

    function checkPermission(e, requiredRoles) {
      const userId = String(e.user_id)
      const groupId = e.group_id ? String(e.group_id) : null
    
      // 白名单验证
      if (config.whiteGroup.length > 0 && groupId && !config.whiteGroup.includes(groupId)) {
        return false
      }
      if (config.whiteQQ.length > 0 && !config.whiteQQ.includes(userId)) {
        return false
      }
    
      // 黑名单验证
      if (config.blackGroup.includes(groupId) || config.blackQQ.includes(userId)) {
        return false
      }
    
      // 权限验证
      const isAdmin = config.masterQQ.includes(userId)
      const isReset = config.permissions.commands.resetGender.includes(userId)
    
      return requiredRoles.some(role => {
        if (role === 'all') return true
        if (role === 'admins') return isAdmin
        if (role === 'reset') return isReset
        return false
      })
    }
export class gender extends plugin {
    constructor () {
      if(!config.features?.genderGuess) return
        super({
            name: '你是男的女的',
            dsc: '你是男的女的',
            event: 'message',
            priority: 500,
            rule: [
                {
                    reg: '((?:\\[CQ:image[^]]+\\])*)\\s*([^#\\/\\s]*)[#\\/]?\\s*男的女的?$',
                    fnc: 'gender'
                },{
                    reg: '^#?添加性别\s*([\s\S]*)',
                    fnc: 'addGender'
                },{
                    reg: '^#?(当前性别列表|性别列表)$',
                    fnc: 'showGenderList'
                },{
                    reg: '^#?删除性别\s*([\s\S]*)',
                    fnc: 'deleteGender'
                },{
                    reg: '^#?自定义数量',
                    fnc: 'setCustomGenderCount'
                },{
                    reg:'^#?重置性别\s*(.*)?',
                    fnc: 'resetGender'
                },{
                    reg:'(#|/)?性别帮助',
                    fnc: 'help'
                }
            ]
        })
      // 初始化数据结构
      this.genderData = { default: [] }
      // json中所有的键
      this.genderKeys = []
      // 加载数据
      this.loadGenderData()
  }
  loadGenderData() {
    try {
      const fileData = JSON.parse(readFileSync(GENDER_DATA_PATH, 'utf-8'))

            this.genderData = {
                ...fileData,
                default: fileData.default || [
                  "男的", "女的", "武装直升机", "无性人",
                  "双性人", "跨性人", "小南梁", "猫娘",
                  "萝莉", "哥布林", "沃尔玛购物袋",
                  "猫粮", "RlinG", "犬娘"
                ]
        }
        this.genderKeys = Object.keys(this.genderData).filter(k => k !== 'default')
    } catch (err) {
      logger.error('性别数据加载失败，初始化默认配置:', err)
      this.genderData = {
        default: [
          "男的","女的","小南梁","猫娘","萝莉","犬娘","沃尔玛购物袋","发送#性别帮助试试","单细胞","草履虫","无性人","武装直升机","双性人"
        ]
      }
      this.saveGenderData()
    }
  }

  // 保存数据方法
  saveGenderData() {
    writeFileSync(GENDER_DATA_PATH, JSON.stringify(this.genderData, null, 2))
  }
    async gender(e) {
      if (Array.isArray(config.whiteGroup) && config.whiteGroup.length > 0 && 
        !config.whiteGroup.includes(String(e.group_id))
      ) {return e.reply("本群未授权使用此功能")
      }
      if (config.blackGroup.includes(String(e.group_id)) || config.blackQQ.includes(String(e.user_id))) {
        return e.reply("当前已被禁止使用此功能")
      }
      const match = e.msg.match(/((?:\[CQ:image[^\]]+\])+)?\s*([^#\/\s]*)[#\/]?\s*男的女的?$/i)
      if (!match) return

      // 提取被询问对象的名字
      const [_, imagesPart, rawName] = match

      // 处理名称
      const sanitizedName = rawName?.trim().replace(/[#\/]/g, '') || ''
      const displayName = sanitizedName ? `【${sanitizedName}】` : '【TA】'


      await e.reply(`${displayName}这么可爱...`)

      await new Promise(resolve => setTimeout(resolve, 750))
      
      const randomGender = this.getRandomGender(e)
    
      await e.reply(`让我猜猜看，TA的性别一定是…………`)

      await new Promise(resolve => setTimeout(resolve, 500))

      await e.reply(randomGender+'!')
      
      return true
    }
  
    getRandomGender(e) {
      const groupId = e?.group_id?.toString()
      const userId = e?.user_id?.toString()
    
      if (groupId && this.genderKeys.includes(groupId)) {
        // 当存在群号专属列表时
        const list = this.genderData[groupId]
        return list[Math.floor(Math.random() * list.length)]
      } else if (userId && this.genderKeys.includes(userId)) {
        // 当存在用户专属列表时
        const list = this.genderData[userId]
        return list[Math.floor(Math.random() * list.length)]
      } else {
        // 如果不存在于群组或用户专属列表，则使用默认列表
        const list = this.genderData.default
        return list[Math.floor(Math.random() * list.length)]
      }
  }


  getGroupConfig(groupId) {
    // 自动初始化群组配置（深拷贝默认列表）
    if (groupId && !this.genderData[groupId]) {
      this.genderData[groupId] = [...this.genderData.default] // 深拷贝
      this.genderKeys.push(groupId)
      this.saveGenderData()
    }
    return this.genderData[groupId] || this.genderData.default
  }
  getUserConfig(userId,groupId) {
    if (groupId) return true // 如果有群号则不使用用户配置
    // 自动初始化用户配置（深拷贝默认列表）
    if (userId && !this.genderData[userId]) {
      this.genderData[userId] = [...this.genderData.default] // 深拷贝
      this.genderKeys.push(userId)
      this.saveGenderData()
    }
    return this.genderData[userId] || this.genderData.default
  }
  // 自动删除性别列表
  // 当性别列表为空或与默认列表相同，则删除该列表
  Automaticdel(groupId,userId) {
     if (groupId || userId) {
          // 独立列表
          const targetList_group = this.getGroupConfig(groupId)
          const targetList_user = this.getUserConfig(userId,groupId)
          const currentConfig = groupId ? targetList_group : targetList_user
          const isEmptyConfig = currentConfig.length === 0;
          const ID = groupId ? groupId : userId;
          const isSameAsDefault = JSON.stringify(currentConfig) === JSON.stringify(this.genderData.default);
          if ((ID !== 'default' && isSameAsDefault) || isEmptyConfig) {
            delete this.genderData[ID]
            this.genderKeys = this.genderKeys.filter(k => k !== ID)
            this.saveGenderData()
          }
        }
  }
    async addGender(e) {
      // 使用权限判定
      if (Array.isArray(config.whiteGroup) && config.whiteGroup.length > 0 && 
        !config.whiteGroup.includes(String(e.group_id))
      ) {return e.reply("本群未授权使用此功能")
      }
      if (config.blackGroup.includes(String(e.group_id)) || config.blackQQ.includes(String(e.user_id))) {
        return e.reply("当前已被禁止使用此功能")
      }
      if (config.permissions.commands.openadmin && config.masterQQ.length > 0 && !config.masterQQ.includes(String(e.user_id))) {
        return e.reply("权限不足，无法执行此操作")
      }
      const input = e.msg.match(/^#?添加性别\s*([\s\S]*)/)[1]?.trim()
      if (!input) return this.reply('请输入要添加的性别（多个用空格分隔）')

      const gendersToAdd = input.split(/\s+/) // 按任意空白符分割
      if (gendersToAdd.length === 0) return

        const groupId = e?.group_id?.toString()
        const userId = e?.user_id?.toString()
        const targetList_group = this.getGroupConfig(groupId)
        const targetList_user = this.getUserConfig(userId,groupId)
        const targetList = groupId ? targetList_group : targetList_user
        const currentTargetList = groupId ? targetList_group : targetList_user;

      
      const results = {
      added: [],
      exists: []
    }
    // 判断性别是否存在性别列表中
    for (const gender of gendersToAdd) {
      if (currentTargetList.includes(gender)) {
        results.exists.push(gender);
      } else {
          currentTargetList.push(gender);
          results.added.push(gender);
      }
    }
    // 自动删除和默认列表相同匹配的和空列表
    this.Automaticdel(groupId,userId)
    // 保存配置
    this.saveGenderData()

    // 构建响应消息
    let reply = []
    if (results.added.length > 0) {
      reply.push(`成功添加：${results.added.join(' ')}`)
    }
    if (results.exists.length > 0) {
      reply.push(`已存在：${results.exists.join(' ')}`)
    }

    reply.push(`\n当前性别列表 ${this.formatList(targetList)} `)
    await this.reply(reply.join(' '))
  }


    async deleteGender(e) {
      // 使用权限判定
      if (Array.isArray(config.whiteGroup) && config.whiteGroup.length > 0 && 
        !config.whiteGroup.includes(String(e.group_id))
      ) {return e.reply("本群未授权使用此功能")
      }
      if (config.blackGroup.includes(String(e.group_id)) || config.blackQQ.includes(String(e.user_id))) {
        return e.reply("当前已被禁止使用此功能")
      }
      if (config.permissions.commands.openadmin && config.masterQQ.length > 0 && !config.masterQQ.includes(String(e.user_id))) {
        return e.reply("权限不足，无法执行此操作")
      }
      const input = e.msg.match(/^#?删除性别\s*([\s\S]*)/)[1]?.trim()
      if (!input) return this.reply('请输入要删除的性别（多个用空格分隔）')

      const gendersToDelete = input.split(/\s+/)
      if (gendersToDelete.length === 0) return


        const groupId = e?.group_id?.toString()
        const userId = e?.user_id?.toString()
        // 独立列表
        const targetList_group = this.getGroupConfig(groupId)
        const targetList_user = this.getUserConfig(userId,groupId)
        const currentTargetList = groupId ? targetList_group : targetList_user

    

        const results = {
          deleted: [],
          notFound: []
        }
        // 判断性别是否存在性别列表中
        for (const gender of gendersToDelete) {
          const index = currentTargetList.indexOf(gender)
          if (index === -1) {
            results.notFound.push(gender)
          } else{
            currentTargetList.splice(index, 1)
            results.deleted.push(gender)
        }
      }  
        // 自动删除和默认列表相同匹配的和空列表
        this.Automaticdel(groupId,userId)
        // 保存配置
        this.saveGenderData()
        // 构建回复消息
        let reply = []
        if (results.deleted.length > 0) {
          reply.push(`已删除：${results.deleted.join(' ')}`)
        }
        if (results.notFound.length > 0) {
          reply.push(`未找到：${results.notFound.join(' ')}`)
        }
        const targetList = groupId ? targetList_group : targetList_user
        reply.push(`\n当前性别列表${this.formatList(targetList)}`)
        await this.reply(reply.join(' '))
      }
    
      // 我也不知道这是什么，能跑就行了
  formatList(list) {
    return `（${list.length}项）：\n ${list.join(' ')}`
  }


  // 查看当前性别列表
  async showGenderList(e) {
    // 使用权限判定
    if (Array.isArray(config.whiteGroup) && config.whiteGroup.length > 0 && 
    !config.whiteGroup.includes(String(e.group_id))
  ) {return e.reply("本群未授权使用此功能")
  }
    // 黑名单检查
    if (config.blackGroup.includes(String(e.group_id)) || config.blackQQ.includes(String(e.user_id))) {
      return e.reply("当前已被禁止使用此功能")
    }
    const groupId = e?.group_id?.toString()
    const userId = e?.user_id?.toString()
    const user = groupId?groupId:userId
    const user1 = this.genderData[user]
    const ID = userId && user1?userId: 'default'
    
    const target = groupId && user1?groupId:ID
    const list = this.genderData[target].join(' ')
    // 对不同的环境进行判断
    const environment = userId && user1?'':'默认'
    const bjdsmmz = groupId && user1?'群':'默认'

    await this.reply([
      `当前${groupId? bjdsmmz : environment}性别列表:\n${list})\n共计 ${this.genderData[target].length} 项(真的是性别吗?)`
    ])
  }
  // 自定义性别数量
    async setCustomGenderCount(e) {
      
      await e.reply('当前自定义性别数量共计:'+this.genderKeys.length+'个群和用户')
    }

    // 重置性别
    async resetGender(e){
       const groupId = e?.group_id?.toString()
       const userId = e?.user_id?.toString()
      // 使用权限判定
      if (Array.isArray(config.whiteGroup) && config.whiteGroup.length > 0 && 
        !config.whiteGroup.includes(String(e.group_id))
      ) {return e.reply("本群未授权使用此功能")
      }
      if (config.blackGroup.includes(String(e.group_id)) || config.blackQQ.includes(String(e.user_id))) {
        return e.reply("当前已被禁止使用此功能")
      }
      // 判定使用哪个
      if(groupId){
        if(config.permissions.commands.openmaster?config.masterQQ.length > 0 && !config.masterQQ.includes(String(e.user_id)):
        config.permissions.commands.resetGender.length > 0 && !config.permissions.commands.resetGender.includes(String(e.user_id))) {
        return e.reply("权限不足，无法执行此操作")
      }
    }
       const match = e.msg.match(/^#?重置性别\s*(.*)?/)
       const input = match?.[1]?.trim() || ''
       const ID = groupId ? groupId : userId
      if(input == "default")
        return e.reply("没有找到你说的这个群哦~")
      // 如果没有输入群号则直接重置当前群的
      if(!input && this.genderData[ID]){
         delete this.genderData[ID]
         this.genderKeys = this.genderKeys.filter(k => k !== ID)
         this.saveGenderData()
         return e.reply("重置成功!")
        }else if (!input&& !this.genderData[ID]){
         return e.reply("当前无自定义性别QAQ!")
        }

      if(input && this.genderData[input]){
        delete this.genderData[input]
        this.genderKeys = this.genderKeys.filter(k => k !== input)
        this.saveGenderData()
        await e.reply("重置成功！")
      }else{
        await e.reply("没有找到你说的这个群哦~")
      }
    }
    // 没空学会使用浏览器渲染qwq……
    async help(e){
      await e.reply('猜性别帮助(以下功能管理员均可控制权限和开关)\n***男的女的\n#添加性别+性别(支持连续添加空格隔开)\n#删除性别+性别(支持连续添加空格隔开)\n#当前性别列表\n#自定义数量\n#重置性别(+群id可选添加，不添加则默认当前群)(除私聊外的管理员指令)\n\n以上功能均自带群和私聊隔离')
    }
}