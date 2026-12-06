/**
 * Sub-Store 远程脚本
 * 功能：从指定订阅获取节点，并注入到 sing-box 模板中
 * 模板：https://raw.githubusercontent.com/westwolfster/sing-box/refs/heads/main/iPhone_tun_new.json
 * 订阅名称：ikuuu_1211
 */

async function operator(proxies = [], targetPlatform, context) {
  // ========== 1. 主动获取订阅节点 ==========
  let nodes = [];
  try {
    const { result } = await produceArtifact({
      type: "subscription",          // 单条订阅
      name: "ikuuu_1211",            // 你的订阅名称
      platform: "JSON",              // 内部格式
      produceType: "internal"        // 返回节点数组
    });
    nodes = result || [];
  } catch (e) {
    console.log("获取订阅失败:", e.message);
    // 如果失败，尝试使用传入的 proxies（兜底）
    nodes = proxies || [];
  }

  if (!nodes || nodes.length === 0) {
    throw new Error("没有获取到任何节点，请检查订阅名称是否为 ikuuu_1211");
  }

  // ========== 2. 获取模板 ==========
  let config;
  try {
    if (typeof $content === "string" && $content.trim().startsWith("{")) {
      config = JSON.parse($content);
    } else {
      const res = await $.http.get({
        url: "https://raw.githubusercontent.com/westwolfster/sing-box/refs/heads/main/iPhone_tun_new.json"
      });
      config = typeof res.body === "string" ? JSON.parse(res.body) : res.body;
    }
  } catch (e) {
    throw new Error("解析模板失败: " + e.message);
  }

  // ========== 3. 转换节点为 sing-box outbound ==========
  const nodeOutbounds = nodes.map((p, i) => {
    const node = { ...p };

    // 确保有 tag
    if (!node.tag) {
      node.tag = node.name || `节点${i + 1}`;
    }

    // 清理 Sub-Store 私有字段
    [
      "name", "id", "collectionName", "subscriptionName",
      "_collection", "_subName", "_noResolve", "extra", "raw",
      "collection", "subName"
    ].forEach(k => delete node[k]);

    return node;
  });

  const nodeTags = nodeOutbounds.map(n => n.tag);

  // ========== 4. 注入到模板 ==========
  // 找到 Auto 并填充节点
  const auto = config.outbounds?.find(o => o.tag === "Auto");
  if (auto) {
    auto.outbounds = nodeTags;
  } else {
    // 没有 Auto 就创建一个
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

  // 把节点 outbound 追加到末尾
  config.outbounds.push(...nodeOutbounds);

  // ========== 5. 返回完整配置 ==========
  return JSON.stringify(config, null, 2);
}
