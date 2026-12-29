(() => {
  "use strict";

  const example = {
    productName: "Brass valve · ½ inch",
    materials: [
      { id: "brass", name: "Brass", purchaseAmount: 59000, purchaseKg: 100, expenses: 1000, scrapRate: 350 },
      { id: "steel", name: "Steel", purchaseAmount: 10000, purchaseKg: 100, expenses: 0, scrapRate: 60 },
      { id: "rubber", name: "Rubber", purchaseAmount: 10000, purchaseKg: 100, expenses: 0, scrapRate: 20 }
    ],
    components: [
      { id: "body", name: "Valve body", quantity: 1, labour: 5, machine: 8, processing: 2, materials: [{ id: "body-brass", materialId: "brass", kg: 0.5, scrapKg: 0.05 }] },
      { id: "stem", name: "Valve stem", quantity: 1, labour: 5, machine: 3, processing: 2, materials: [{ id: "stem-steel", materialId: "steel", kg: 0.3, scrapKg: 0 }] },
      { id: "handle", name: "Handle", quantity: 1, labour: 3, machine: 3, processing: 1, materials: [{ id: "handle-steel", materialId: "steel", kg: 0.18, scrapKg: 0.01 }] },
      { id: "washer", name: "Washer", quantity: 2, labour: 0.5, machine: 0.25, processing: 0.25, materials: [{ id: "washer-rubber", materialId: "rubber", kg: 0.02, scrapKg: 0.001 }] },
      { id: "nut", name: "Nut", quantity: 1, labour: 1, machine: 1, processing: 1, materials: [{ id: "nut-steel", materialId: "steel", kg: 0.02, scrapKg: 0 }] }
    ],
    settings: {
      assemblyLabour: 5, assemblyMachine: 2, assemblyOther: 3,
      monthlyElectricity: 30000, monthlyLabour: 15000,
      machineHoursPerDay: 10, productionPerDay: 175, workingDaysPerMonth: 26,
      bagCost: 0.5, smallBoxCost: 12, valvesPerBox: 20, cartonCost: 40, boxesPerCarton: 5,
      transportCost: 1500, deliveredQuantity: 500, profitMethod: "margin", profitPercent: 20
    }
  };

  let state = structuredClone(example);
  const $ = (selector, root = document) => root.querySelector(selector);
  const number = value => {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };
  const money = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0);
  const esc = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const materialById = id => state.materials.find(material => material.id === id);
  const effectiveRate = material => material.purchaseKg > 0
    ? (material.purchaseAmount + material.expenses) / material.purchaseKg : 0;
  const setText = (id, value) => { $(`#${id}`).textContent = value; };

  function renderMaterials() {
    const body = $("#materials-body");
    if (!state.materials.length) {
      body.innerHTML = '<tr><td colspan="7" class="empty-note">Add a raw material to start building your bill of materials.</td></tr>';
      return;
    }
    body.innerHTML = state.materials.map(material => `
      <tr data-material-id="${esc(material.id)}">
        <td><input data-material-field="name" value="${esc(material.name)}" aria-label="Material name"></td>
        <td><input data-material-field="purchaseAmount" type="number" min="0" step="0.01" value="${material.purchaseAmount}" aria-label="${esc(material.name)} purchase amount"></td>
        <td><input data-material-field="purchaseKg" type="number" min="0" step="0.001" value="${material.purchaseKg}" aria-label="${esc(material.name)} purchased kilograms"></td>
        <td><input data-material-field="expenses" type="number" min="0" step="0.01" value="${material.expenses}" aria-label="${esc(material.name)} extra expenses"></td>
        <td><input data-material-field="scrapRate" type="number" min="0" step="0.01" value="${material.scrapRate}" aria-label="${esc(material.name)} scrap rate"></td>
        <td class="effective-rate">${money(effectiveRate(material))}</td>
        <td><button type="button" class="remove-button" data-remove-material="${esc(material.id)}" aria-label="Remove ${esc(material.name)}">×</button></td>
      </tr>`).join("");
  }

  function renderComponents() {
    const list = $("#components-list");
    if (!state.components.length) {
      list.innerHTML = '<div class="empty-note">No components yet. Add the parts required to make one valve.</div>';
      return;
    }
    list.innerHTML = state.components.map(component => {
      const materialLines = component.materials.map(line => {
        const rate = effectiveRate(materialById(line.materialId) || { purchaseKg: 0, purchaseAmount: 0, expenses: 0 });
        const scrapRate = number((materialById(line.materialId) || {}).scrapRate);
        const options = state.materials.map(material =>
          `<option value="${esc(material.id)}" ${material.id === line.materialId ? "selected" : ""}>${esc(material.name)}</option>`).join("");
        return `
          <div class="material-line" data-line-id="${esc(line.id)}">
            <select data-line-field="materialId" aria-label="Material for ${esc(component.name)}">
              ${state.materials.length ? options : '<option value="">Add a material first</option>'}
            </select>
            <input data-line-field="kg" type="number" min="0" step="0.001" value="${line.kg}" aria-label="Input kilograms per component">
            <span class="line-cost">${money(number(line.kg) * rate)}</span>
            <input data-line-field="scrapKg" type="number" min="0" step="0.001" value="${line.scrapKg}" aria-label="Scrap kilograms per component">
            <span class="line-scrap">${money(number(line.scrapKg) * scrapRate)}</span>
            <span></span>
            <button type="button" class="remove-button" data-remove-line="${esc(line.id)}" aria-label="Remove material line">×</button>
          </div>`;
      }).join("");
      const totals = componentTotals(component);
      return `
        <article class="component-card" data-component-id="${esc(component.id)}">
          <div class="component-head">
            <span class="component-label">COMPONENT</span>
            <input class="component-name" data-component-field="name" value="${esc(component.name)}" aria-label="Component name">
            <label class="quantity-field">Qty / valve <input data-component-field="quantity" type="number" min="0" step="1" value="${component.quantity}" aria-label="Component quantity per valve"></label>
            <span class="component-total">${money(totals.net * number(component.quantity))} / valve</span>
            <button type="button" class="remove-button" data-remove-component="${esc(component.id)}" aria-label="Remove ${esc(component.name)}">×</button>
          </div>
          <div class="component-body">
            <div class="component-material-head"><span>Raw material</span><span>Input kg / part</span><span>Material cost</span><span>Scrap kg / part</span><span>Recovery</span><span></span><span></span></div>
            ${materialLines || '<div class="empty-note">Add a material line for this component.</div>'}
            <button type="button" class="button button-secondary button-small add-material-line"><span class="plus">+</span> Add material</button>
            <div class="component-costline">
              <label class="cost-input">Direct labour <b>₹</b><input data-component-field="labour" type="number" min="0" step="0.01" value="${component.labour}"></label>
              <label class="cost-input">Machine <b>₹</b><input data-component-field="machine" type="number" min="0" step="0.01" value="${component.machine}"></label>
              <label class="cost-input">Other processing <b>₹</b><input data-component-field="processing" type="number" min="0" step="0.01" value="${component.processing}"></label>
              <span class="cost-breakdown">Net component: <strong>${money(totals.net)}</strong> × ${number(component.quantity)} per valve</span>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  function componentTotals(component) {
    const materialCost = component.materials.reduce((sum, line) => {
      const material = materialById(line.materialId);
      return sum + number(line.kg) * (material ? effectiveRate(material) : 0);
    }, 0);
    const scrap = component.materials.reduce((sum, line) => {
      const material = materialById(line.materialId);
      return sum + number(line.scrapKg) * (material ? number(material.scrapRate) : 0);
    }, 0);
    const gross = materialCost + number(component.labour) + number(component.machine) + number(component.processing);
    return { gross, scrap, net: Math.max(0, gross - scrap) };
  }

  function calculate() {
    const components = state.components.reduce((sum, component) => {
      const totals = componentTotals(component);
      sum.gross += totals.gross * number(component.quantity);
      sum.scrap += totals.scrap * number(component.quantity);
      sum.net += totals.net * number(component.quantity);
      return sum;
    }, { gross: 0, scrap: 0, net: 0 });
    const assembly = number(state.settings.assemblyLabour) + number(state.settings.assemblyMachine) + number(state.settings.assemblyOther);
    const monthlyExpenses = number(state.settings.monthlyElectricity) + number(state.settings.monthlyLabour);
    const workingDays = number(state.settings.workingDaysPerMonth);
    const machineHoursPerDay = number(state.settings.machineHoursPerDay);
    const productionPerDay = number(state.settings.productionPerDay);
    const productiveHours = machineHoursPerDay * workingDays;
    const overheadRate = productiveHours > 0 ? monthlyExpenses / productiveHours : 0;
    const machineHoursPerUnit = productionPerDay > 0 ? machineHoursPerDay / productionPerDay : 0;
    const overhead = overheadRate * machineHoursPerUnit;
    const estimatedMonthlyProduction = productionPerDay * workingDays;
    const valvesPerBox = Math.max(1, number(state.settings.valvesPerBox));
    const boxesPerCarton = Math.max(1, number(state.settings.boxesPerCarton));
    const packaging = number(state.settings.bagCost) +
      number(state.settings.smallBoxCost) / valvesPerBox +
      number(state.settings.cartonCost) / (valvesPerBox * boxesPerCarton);
    const transportQuantity = number(state.settings.deliveredQuantity);
    const transport = transportQuantity > 0 ? number(state.settings.transportCost) / transportQuantity : 0;
    const grossManufacturing = components.gross + assembly + overhead + packaging;
    const netManufacturing = Math.max(0, grossManufacturing - components.scrap);
    const delivered = netManufacturing + transport;
    const percent = number(state.settings.profitPercent);
    const selling = state.settings.profitMethod === "margin"
      ? delivered / Math.max(0.0001, 1 - Math.min(percent, 99.99) / 100)
      : delivered * (1 + percent / 100);
    return { components, assembly, overhead, overheadRate, machineHoursPerUnit, estimatedMonthlyProduction, packaging, transport, grossManufacturing, netManufacturing, delivered, selling };
  }

  function updateResults() {
    const result = calculate();
    const percent = number(state.settings.profitPercent);
    setText("gross-total", money(result.grossManufacturing));
    setText("net-total", money(result.netManufacturing));
    setText("delivered-total", money(result.delivered));
    setText("selling-total", money(result.selling));
    setText("overhead-total", money(result.overhead));
    setText("overhead-breakdown", `${money(result.overheadRate)} / machine hour · ${result.estimatedMonthlyProduction} units / month`);
    setText("packaging-total", money(result.packaging));
    setText("transport-total", money(result.transport));
    setText("breakdown-components", money(result.components.gross));
    setText("breakdown-assembly", money(result.assembly));
    setText("breakdown-overhead", money(result.overhead));
    setText("breakdown-packaging", money(result.packaging));
    setText("breakdown-gross", money(result.grossManufacturing));
    setText("breakdown-scrap", `−${money(result.components.scrap)}`);
    setText("breakdown-net", money(result.netManufacturing));
    setText("breakdown-transport", money(result.transport));
    setText("breakdown-delivered", money(result.delivered));
    setText("breakdown-selling", money(result.selling));
    const isMargin = state.settings.profitMethod === "margin";
    setText("price-result-label", isMargin ? "Suggested selling price" : "Suggested price with markup");
    setText("price-method-note", `${isMargin ? "Includes target profit margin" : "Includes cost markup"}, before applicable GST`);
    setText("profit-label", isMargin ? "Target profit margin" : "Cost markup");
    setText("breakdown-title", state.productName || "Untitled product");
    setText("profit-summary", `At ${percent}% target ${isMargin ? "margin" : "markup"}`);
  }

  function renderAll() {
    $("#product-name").value = state.productName;
    renderMaterials();
    renderComponents();
    document.querySelectorAll("[data-setting]").forEach(input => {
      input.value = state.settings[input.dataset.setting];
    });
    updateResults();
  }

  function refreshEditableDisplays() {
    state.materials.forEach(material => {
      const row = $(`[data-material-id="${CSS.escape(material.id)}"]`);
      if (row) row.querySelector(".effective-rate").textContent = money(effectiveRate(material));
    });

    document.querySelectorAll(".material-line[data-line-id]").forEach(element => {
      const componentCard = element.closest("[data-component-id]");
      const component = state.components.find(item => item.id === componentCard.dataset.componentId);
      const line = component?.materials.find(item => item.id === element.dataset.lineId);
      if (!line) return;
      const material = materialById(line.materialId);
      element.querySelector(".line-cost").textContent = money(number(line.kg) * (material ? effectiveRate(material) : 0));
      element.querySelector(".line-scrap").textContent = money(number(line.scrapKg) * (material ? number(material.scrapRate) : 0));
      const select = element.querySelector("select");
      if (select) {
        [...select.options].forEach(option => {
          const optionMaterial = materialById(option.value);
          if (optionMaterial) option.textContent = optionMaterial.name;
        });
      }
    });

    state.components.forEach(component => {
      const card = $(`[data-component-id="${CSS.escape(component.id)}"]`);
      if (!card) return;
      const totals = componentTotals(component);
      card.querySelector(".component-total").textContent = `${money(totals.net * number(component.quantity))} / valve`;
      card.querySelector(".cost-breakdown").textContent = `Net component: ${money(totals.net)} × ${number(component.quantity)} per valve`;
    });
  }

  const makeId = prefix => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  $("#product-name").addEventListener("input", event => {
    state.productName = event.target.value;
    updateResults();
  });
  $("#add-material").addEventListener("click", () => {
    state.materials.push({ id: makeId("material"), name: "New material", purchaseAmount: 0, purchaseKg: 0, expenses: 0, scrapRate: 0 });
    renderMaterials();
    renderComponents();
  });
  $("#add-component").addEventListener("click", () => {
    state.components.push({
      id: makeId("component"), name: "New component", quantity: 1, labour: 0, machine: 0, processing: 0,
      materials: state.materials.length ? [{ id: makeId("line"), materialId: state.materials[0].id, kg: 0, scrapKg: 0 }] : []
    });
    renderComponents();
  });
  $("#reset-button").addEventListener("click", () => {
    state = structuredClone(example);
    renderAll();
  });

  $("#materials-body").addEventListener("input", event => {
    const field = event.target.dataset.materialField;
    if (!field) return;
    const row = event.target.closest("[data-material-id]");
    const material = materialById(row.dataset.materialId);
    if (!material) return;
    material[field] = field === "name" ? event.target.value : number(event.target.value);
    refreshEditableDisplays();
    updateResults();
  });
  $("#materials-body").addEventListener("click", event => {
    const id = event.target.dataset.removeMaterial;
    if (!id) return;
    state.materials = state.materials.filter(material => material.id !== id);
    state.components.forEach(component => { component.materials = component.materials.filter(line => line.materialId !== id); });
    renderMaterials();
    renderComponents();
    updateResults();
  });
  $("#components-list").addEventListener("input", event => {
    const componentField = event.target.dataset.componentField;
    const lineField = event.target.dataset.lineField;
    if (!componentField && !lineField) return;
    const card = event.target.closest("[data-component-id]");
    const component = state.components.find(item => item.id === card.dataset.componentId);
    if (!component) return;
    if (componentField) {
      component[componentField] = componentField === "name" ? event.target.value : number(event.target.value);
    } else {
      const line = component.materials.find(item => item.id === event.target.closest("[data-line-id]").dataset.lineId);
      if (line) line[lineField] = lineField === "materialId" ? event.target.value : number(event.target.value);
    }
    refreshEditableDisplays();
    updateResults();
  });
  $("#components-list").addEventListener("change", event => {
    if (!event.target.matches('[data-line-field="materialId"]')) return;
    const card = event.target.closest("[data-component-id]");
    const component = state.components.find(item => item.id === card.dataset.componentId);
    const line = component?.materials.find(item => item.id === event.target.closest("[data-line-id]").dataset.lineId);
    if (line) line.materialId = event.target.value;
    refreshEditableDisplays();
    updateResults();
  });
  $("#components-list").addEventListener("click", event => {
    const card = event.target.closest("[data-component-id]");
    if (!card) return;
    const component = state.components.find(item => item.id === card.dataset.componentId);
    if (!component) return;
    if (event.target.matches(".add-material-line")) {
      if (!state.materials.length) {
        window.alert("Add a raw material before adding a material line.");
        return;
      }
      component.materials.push({ id: makeId("line"), materialId: state.materials[0].id, kg: 0, scrapKg: 0 });
    } else if (event.target.dataset.removeComponent) {
      state.components = state.components.filter(item => item.id !== event.target.dataset.removeComponent);
    } else if (event.target.dataset.removeLine) {
      component.materials = component.materials.filter(item => item.id !== event.target.dataset.removeLine);
    } else {
      return;
    }
    renderComponents();
    updateResults();
  });
  document.querySelectorAll("[data-setting]").forEach(input => {
    const update = () => {
      const key = input.dataset.setting;
      state.settings[key] = input.type === "number" ? number(input.value) : input.value;
      updateResults();
    };
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });

  $("#calculator").addEventListener("keydown", event => {
    if (event.key !== "Enter" || !event.target.matches("input:not([type='hidden']), select")) return;
    const fields = [...$("#calculator").querySelectorAll("input:not([type='hidden']), select")]
      .filter(field => !field.disabled && field.getClientRects().length > 0);
    const currentIndex = fields.indexOf(event.target);
    if (currentIndex < 0) return;
    event.preventDefault();
    fields[(currentIndex + 1) % fields.length].focus();
  });

  renderAll();
})();
