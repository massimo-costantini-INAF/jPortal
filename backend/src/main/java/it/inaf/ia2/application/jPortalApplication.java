/*
 * This file is part of vlkb-data-access
 * Copyright (C) 2023 Istituto Nazionale di Astrofisica
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

package it.inaf.ia2.application;

import it.inaf.ia2.aa.AuthConfig;
import it.inaf.ia2.aa.LoginFilter;
import it.inaf.ia2.aa.UserManager;
import it.inaf.ia2.aa.ServiceLocator;
import it.inaf.ia2.rap.client.ClientCredentialsRapClient;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.core.Ordered;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;

@SpringBootApplication
public class jPortalApplication {

    public static void main(String[] args) {
	SpringApplication.run(jPortalApplication.class, args);
    }

    @Bean
    public FilterRegistrationBean preLoginFilterRegistration() {
        FilterRegistrationBean bean = new FilterRegistrationBean();
        bean.setFilter(new PreLoginFilter());
        bean.addUrlPatterns("/login");
        bean.setOrder(Ordered.HIGHEST_PRECEDENCE);
        return bean;
    }

    @Bean
    public FilterRegistrationBean loginFilterRegistration() {
        FilterRegistrationBean registration = new FilterRegistrationBean();
        registration.setFilter(new LoginFilter());
        registration.addUrlPatterns("/login");
        return registration;
    }
    
    @Bean
    public FilterRegistrationBean userFilterRegistration() {
        FilterRegistrationBean registration = new FilterRegistrationBean();
        registration.setFilter(new UserFilter());
        registration.addUrlPatterns("/*");
        return registration;
    }

    @Bean
    public UserManager userManager() {
        return ServiceLocator.getInstance().getUserManager();
    }
    
    @Bean
    public ClientCredentialsRapClient gmsRapClient() {

        AuthConfig config = ServiceLocator.getInstance().getConfig();

        ClientCredentialsRapClient rapClient = new ClientCredentialsRapClient(config.getRapBaseUri());
        rapClient.setClientId(config.getClientId());
        rapClient.setClientSecret(config.getClientSecret());
        return rapClient;
    }

}
