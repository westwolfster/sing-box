/**
 * Sub-Store 远程脚本
 * 功能：将当前订阅节点注入到 sing-box 模板（iPhone_tun_new.json）中
 * 适配模板：https://raw.githubusercontent.com/westwolfster/sing-box/refs/heads/main/iPhone_tun_new.json
 */

async function operator(proxies = [], targetPlatform, context) {
  // 获取当前文件内容（也就是你的模板）
  let config;
  try {
    // 优先使用当前文件内容
    if (typeof $content === "string" && $content.trim()) {
      config = JSON.parse($content);
    } else {
      // 如果没有内容，则远程拉取模板
      const res = await $.http.get({
        url: "https://raw.githubusercontent.com/westwolfster/sing-box/refs/heads/main/iPhone_tun_new.json",
      });
      config = typeof res.body === "string" ? JSON.parse(res.body) : res.body;
    }
  } catch (e) {
    throw new Error("解析模板失败: " + e.message);
  }

  // 把 Sub-Store 节点转换成 sing-box outbound
  const nodeOutbounds = proxies.map((p, i) => {
    const node = { ...p };

    // 确保有 tag
    if (!node.tag) {
      node.tag = node.name || `节点${i + 1}`;
    }

    // 清理 Sub-Store 私有字段，防止 sing-box 报错
    const removeKeys = [
      "name", "id", "collectionName", "subscriptionName",
      "_collection", "_subName", "_noResolve", "extra", "raw"
    ];
    removeKeys.forEach(k => delete node[k]);

    return node;
  });

  const nodeTags = nodeOutbounds.map(n => n.tag);

  // 找到 Auto（urltest）并注入节点
  const auto = config.outbounds?.find(o => o.tag === "Auto");
  if (auto && auto.type === "urltest") {
    auto.outbounds = nodeTags;
  } else {
    // 如果模板里没有 Auto，就创建一个
    config.outbounds = config.outbounds || [];
    config.outbounds.push({
      tag: "Auto",
      type: "urltest",
      outbounds: nodeTags,
      url: "https://www.gstatic.com/generate_204",
      interval: "3m",
      tolerance: 75
    });
  }

  // 把节点 outbound 追加到 outbounds 末尾
  config.outbounds.push(...nodeOutbounds);

  // 返回完整配置
  return JSON.stringify(config, null, 2);
}