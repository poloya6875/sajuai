const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withMainApplication,
} = require('expo/config-plugins');

const BILLING_MODULE_KT = `package com.hyunmuk.sajuroast

import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AdFreeBillingModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), PurchasesUpdatedListener {

  private var billingClient: BillingClient? = null
  private var pendingPurchasePromise: Promise? = null
  private var pendingProductId: String? = null

  override fun getName(): String = "AdFreeBilling"

  private fun ensureConnected(onReady: (BillingClient) -> Unit, onError: (String) -> Unit) {
    val existing = billingClient
    if (existing != null && existing.isReady) {
      onReady(existing)
      return
    }
    val client = BillingClient.newBuilder(reactContext)
      .setListener(this)
      .enablePendingPurchases(
        PendingPurchasesParams.newBuilder()
          .enableOneTimeProducts()
          .build()
      )
      .build()
    billingClient = client
    client.startConnection(object : BillingClientStateListener {
      override fun onBillingSetupFinished(result: BillingResult) {
        if (result.responseCode == BillingClient.BillingResponseCode.OK) {
          onReady(client)
        } else {
          onError(result.debugMessage.ifBlank { "Google Play 결제 연결에 실패했습니다." })
        }
      }

      override fun onBillingServiceDisconnected() {
        // Reconnects on next call
      }
    })
  }

  private fun acknowledgeIfNeeded(client: BillingClient, purchase: Purchase, onDone: () -> Unit) {
    if (purchase.purchaseState != Purchase.PurchaseState.PURCHASED) {
      onDone()
      return
    }
    if (purchase.isAcknowledged) {
      onDone()
      return
    }
    val params = AcknowledgePurchaseParams.newBuilder()
      .setPurchaseToken(purchase.purchaseToken)
      .build()
    client.acknowledgePurchase(params) {
      onDone()
    }
  }

  @ReactMethod
  fun queryProductPrice(productId: String, promise: Promise) {
    ensureConnected(
      onReady = { client ->
        val product = QueryProductDetailsParams.Product.newBuilder()
          .setProductId(productId)
          .setProductType(BillingClient.ProductType.INAPP)
          .build()
        val params = QueryProductDetailsParams.newBuilder()
          .setProductList(listOf(product))
          .build()
        client.queryProductDetailsAsync(params) { result, queryResult ->
          val list = queryResult.productDetailsList
          if (result.responseCode == BillingClient.BillingResponseCode.OK && list.isNotEmpty()) {
            val details = list[0]
            val offer = details.oneTimePurchaseOfferDetailsList?.firstOrNull()
              ?: details.oneTimePurchaseOfferDetails
            val price = offer?.formattedPrice ?: ""
            promise.resolve(price)
          } else {
            promise.resolve("")
          }
        }
      },
      onError = { promise.resolve("") }
    )
  }

  @ReactMethod
  fun restorePurchases(productId: String, promise: Promise) {
    ensureConnected(
      onReady = { client ->
        val params = QueryPurchasesParams.newBuilder()
          .setProductType(BillingClient.ProductType.INAPP)
          .build()
        client.queryPurchasesAsync(params) { result, purchases ->
          if (result.responseCode != BillingClient.BillingResponseCode.OK) {
            promise.resolve(false)
            return@queryPurchasesAsync
          }
          val owned = purchases.firstOrNull {
            it.products.contains(productId) && it.purchaseState == Purchase.PurchaseState.PURCHASED
          }
          if (owned != null) {
            acknowledgeIfNeeded(client, owned) {
              promise.resolve(true)
            }
          } else {
            promise.resolve(false)
          }
        }
      },
      onError = { promise.resolve(false) }
    )
  }

  @ReactMethod
  fun purchaseAdFree(productId: String, promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "결제 화면을 열 수 없습니다.")
      return
    }
    ensureConnected(
      onReady = { client ->
        val product = QueryProductDetailsParams.Product.newBuilder()
          .setProductId(productId)
          .setProductType(BillingClient.ProductType.INAPP)
          .build()
        val params = QueryProductDetailsParams.newBuilder()
          .setProductList(listOf(product))
          .build()
        client.queryProductDetailsAsync(params) { result, queryResult ->
          val list = queryResult.productDetailsList
          if (result.responseCode != BillingClient.BillingResponseCode.OK || list.isEmpty()) {
            val unfetched = queryResult.unfetchedProductList.firstOrNull()?.statusCode
            val codeInfo = if (unfetched != null) " (code:\$unfetched)" else " (rc:\${result.responseCode})"
            promise.reject("PRODUCT_NOT_FOUND", "스토어에서 상품을 불러오지 못했습니다.\$codeInfo")
            return@queryProductDetailsAsync
          }
          val details: ProductDetails = list[0]
          val offer = details.oneTimePurchaseOfferDetailsList?.firstOrNull()
            ?: details.oneTimePurchaseOfferDetails
          val productParamsBuilder = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(details)
          val token = offer?.offerToken
          if (!token.isNullOrBlank()) {
            productParamsBuilder.setOfferToken(token)
          }
          val productParams = productParamsBuilder.build()
          val flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(productParams))
            .build()
          pendingPurchasePromise = promise
          pendingProductId = productId
          val launchResult = client.launchBillingFlow(activity, flowParams)
          if (launchResult.responseCode != BillingClient.BillingResponseCode.OK) {
            pendingPurchasePromise = null
            pendingProductId = null
            promise.reject("LAUNCH_FAILED", launchResult.debugMessage.ifBlank { "결제 창 실행 실패" })
          }
        }
      },
      onError = { msg -> promise.reject("BILLING_INIT", msg) }
    )
  }

  override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
    val promise = pendingPurchasePromise ?: return
    val targetId = pendingProductId ?: ""
    pendingPurchasePromise = null
    pendingProductId = null

    when (result.responseCode) {
      BillingClient.BillingResponseCode.OK -> {
        val matched = purchases?.firstOrNull {
          it.products.contains(targetId) && it.purchaseState == Purchase.PurchaseState.PURCHASED
        }
        val client = billingClient
        if (matched != null && client != null) {
          acknowledgeIfNeeded(client, matched) {
            promise.resolve(true)
          }
        } else {
          promise.resolve(false)
        }
      }
      BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> {
        promise.resolve(true)
      }
      BillingClient.BillingResponseCode.USER_CANCELED -> {
        promise.resolve(false)
      }
      else -> {
        promise.reject("PURCHASE_FAILED", result.debugMessage.ifBlank { "결제가 완료되지 않았습니다." })
      }
    }
  }
}
`;

const BILLING_PACKAGE_KT = `package com.hyunmuk.sajuroast

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class AdFreeBillingPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(AdFreeBillingModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

module.exports = function withGooglePlayBilling(config) {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const hasBilling = manifest['uses-permission'].some(
      (p) => p.$?.['android:name'] === 'com.android.vending.BILLING'
    );
    if (!hasBilling) {
      manifest['uses-permission'].push({
        $: { 'android:name': 'com.android.vending.BILLING' },
      });
    }
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('com.android.billingclient:billing-ktx')) {
      contents = contents.replace(
        /dependencies\s*\{/,
        `dependencies {\n    implementation("com.android.billingclient:billing-ktx:8.3.0")`
      );
      cfg.modResults.contents = contents;
    }
    return cfg;
  });

  config = withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('AdFreeBillingPackage()')) {
      contents = contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n          add(AdFreeBillingPackage())'
      );
      cfg.modResults.contents = contents;
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const pkgDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        'com',
        'hyunmuk',
        'sajuroast'
      );
      fs.mkdirSync(pkgDir, { recursive: true });
      fs.writeFileSync(path.join(pkgDir, 'AdFreeBillingModule.kt'), BILLING_MODULE_KT, 'utf8');
      fs.writeFileSync(path.join(pkgDir, 'AdFreeBillingPackage.kt'), BILLING_PACKAGE_KT, 'utf8');
      return cfg;
    },
  ]);

  return config;
};
