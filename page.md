flowchart TD
    DB["data/mockRecipes.ts<br/>(之後換成 SQLite db/recipes.ts)"]

    subgraph TABS["app/(tabs)"]
        HOME["homescreen.tsx<br/>管理 search / tag / status state"]
        MORE["more.tsx<br/>更多 / 設定頁"]
    end

    SEARCH["recipeSearch.tsx<br/>搜尋框 + 標籤/狀態篩選"]
    LIST["recipeList.tsx<br/>FlatList 清單"]
    CARD["recipeListInfo.tsx<br/>單張食譜卡片"]
    DETAIL["screens/recipe.tsx<br/>食譜詳情頁"]

    STATE["stateDetail.tsx<br/>3 張統計卡: 全部 / 待嘗試 / 已嘗試"]
    ADD["recipeAdd.tsx<br/>新增 / 編輯食譜頁"]
    TYPES["EditTypes.tsx<br/>標籤管理頁"]
    DATA["data.tsx<br/>關於 / 資料說頁"]明

    HOME <-->|底部 Tab 切換| MORE

    DB -->|提供食譜資料| HOME
    DB -->|統計數量| STATE

    HOME -->|props: 目前篩選條件| SEARCH
    SEARCH -.事件: 更新關鍵字/標籤/狀態.-> HOME
    HOME -->|props: 篩選後的 recipes| LIST
    LIST --> CARD
    CARD -->|點擊跳轉 id| DETAIL
    DETAIL -->|返回| HOME

    MORE --> STATE
    STATE -->|點擊卡片: 帶 status 參數導回<br/>all / pending / tried| HOME

    HOME -->|點擊 + 新增| ADD
    MORE -->|新增食譜| ADD
    DETAIL -.點擊編輯.-> ADD
    ADD -->|寫入資料| DB
    ADD -->|儲存 / 返回 router.back| HOME

    MORE -->|標籤管理| TYPES
    TYPES -->|更新標籤| DB

    MORE -->|關於| DATA
