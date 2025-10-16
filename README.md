

# gender-plugin

一款猜(or 随机)男的女的的插件适配Miao-Yunzai,可自定义其性别十一分的好玩(搞笑程度也很不错滴~！)
无聊的时候写的，隔了三个月才发出来上学太忙了，虽然有点少但还是很好玩的群友好评++
支持miao,Trss

# 安装

进入Yunzai根目录，最好的话有梯子还是挂梯子

使用 github

```bash
git clone --depth=1 https://github.com/mingyi-3535/gender-plugin.git ./plugins/gender-plugin
cd gender-plugin
pnpm init
```

# 注意事项(Trss用户重点看)

使用Trss的需要修改gender-plugin\config里的config-loader.js文件的第十一行把
```bash
'/root/Miao-Yunzai/config/config/other.yaml'
```

改成
```bash
'Yunzai-Bot/Yunzai/config/config/other.yaml'
```



# 功能(or 指令)

<font color='red'>以下功能均自带隔离包括群隔离私聊隔离</font>

[text]男的女的
添加性别 [text]
当前性别列表
删除性别 [text]
自定义数量
重置性别 [text]
性别帮助

